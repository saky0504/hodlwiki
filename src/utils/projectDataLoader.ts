/**
 * Project Data Loader
 * IPFS/컨트랙트에서 프로젝트 데이터를 가져오는 공통 유틸리티
 * CDN 연동 규칙을 통일하여 사용
 */

import { fetchContractData, fetchCollectionStats, fetchNFTMetadata, NFTMetadata } from './contractUtils';
import { getIPFSImageUrl } from './ipfsCDN';
import { inferBlockchain } from './commonResources';
import { cdnConfig, knownCreators, collectionsConfig, type BlockchainType } from '../config/projectConfig';
import { loadProjectDataFromSupabase } from './loadProjectDataFromSupabase';

export interface ProjectData {
  name?: string;
  creator?: string;
  image?: string; // 프로젝트 로고/이미지
  description?: string;
  floorPrice?: number;
  items?: number;
  totalVolume?: number;
  listedPercent?: number;
  symbol?: string;
}

/**
 * 프로젝트 데이터 로드
 * IPFS/컨트랙트에서 모든 정보를 가져와서 통일된 형태로 반환
 */
export async function loadProjectData(
  contractAddress: string,
  blockchain?: BlockchainType
): Promise<ProjectData | null> {
  if (!contractAddress || !contractAddress.startsWith('0x') || contractAddress.length !== 42) {
    return null;
  }

  // 1. 먼저 Supabase에서 가져오기 (즉시 반환, 빠른 로딩, 타임아웃 500ms)
  let supabaseData: Awaited<ReturnType<typeof loadProjectDataFromSupabase>> | null = null;
  try {
    supabaseData = await Promise.race([
      loadProjectDataFromSupabase(contractAddress, blockchain),
      new Promise<null>((_, reject) => 
        setTimeout(() => reject(new Error('Supabase timeout')), 200)
      ),
    ]) as Awaited<ReturnType<typeof loadProjectDataFromSupabase>>;
  } catch (e) {
    // Supabase 조회 실패 또는 타임아웃 시 즉시 온체인으로
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.log('[loadProjectData] Supabase query failed or timeout, fetching from on-chain');
    }
  }
  if (supabaseData && supabaseData.name) {
    // Supabase에 데이터가 있으면 즉시 반환
    // 단, items가 없거나 0이면 온체인에서 가져오기 (nfts 테이블의 count는 신뢰할 수 없음)
    if (supabaseData.items === undefined || supabaseData.items === 0) {
      // items가 없으면 온체인에서 가져오기 (블로킹)
      const onChainData = await loadProjectDataFromOnChain(contractAddress, blockchain);
      if (onChainData) {
        return onChainData;
      }
    }
    
    const result: ProjectData = {
      name: supabaseData.name,
      image: supabaseData.image,
      description: supabaseData.description,
      items: supabaseData.items,
      // RPC로 가져올 수 없는 정보는 undefined
    };
    
    // 백그라운드에서 온체인 데이터로 업데이트 (비동기, 블로킹 없음, 5초 후 실행하여 초기 로딩 방해 안 함)
    setTimeout(() => {
      loadProjectDataFromOnChain(contractAddress, blockchain)
        .then((onChainData) => {
          // collections 테이블 업데이트 제거 (404 에러 방지 - 테이블이 존재하지 않음)
        })
        .catch(() => {
          // 온체인 업데이트 실패해도 무시 (이미 Supabase 데이터 반환됨)
        });
    }, 10000); // 10초 후 백그라운드 업데이트 (초기 로딩 방해 안 함)
    
    return result;
  }
  
  // 2. Supabase에 없으면 온체인에서 가져오기
  return await loadProjectDataFromOnChain(contractAddress, blockchain);
}

async function loadProjectDataFromOnChain(
  contractAddress: string,
  blockchain?: BlockchainType
): Promise<ProjectData | null> {
  try {
    // 블록체인 추론
    const actualBlockchain = blockchain || inferBlockchain(contractAddress);

    // 컨트랙트 데이터와 컬렉션 통계를 병렬로 가져오기
    const [contractData, collectionStats] = await Promise.all([
      fetchContractData(contractAddress, actualBlockchain).catch(() => {
        return { name: contractAddress.slice(0, 6) + '...' + contractAddress.slice(-4), totalSupply: 0 };
      }),
      fetchCollectionStats(contractAddress, actualBlockchain).catch(() => {
        return { floorPrice: 0, volume24h: 0, change24h: 0, listedCount: 0 };
      }),
    ]);

    // 제작자 정보 가져오기
    const creator = await getCreatorInfo(contractAddress, actualBlockchain).catch(() => {
      return null; // 에러 시 null 반환 (표시하지 않음)
    });

    // 프로젝트 이미지 가져오기 (여러 tokenId 시도)
    const projectImage = await getProjectImage(contractAddress, actualBlockchain).catch(() => {
      return undefined;
    });

    // 프로젝트 설명 가져오기
    const description = await getProjectDescription(contractAddress, actualBlockchain).catch(() => {
      return undefined;
    });

    // 프로젝트 이름 우선순위: 컨트랙트 이름(온체인) > projectConfig > 주소 축약형
    // 온체인 데이터가 가장 정확하므로 우선 사용
    const configItem = collectionsConfig.find(
      (c) => c.id.toLowerCase() === contractAddress.toLowerCase()
    );
    const projectName = contractData.name || configItem?.name || contractAddress.slice(0, 6) + '...' + contractAddress.slice(-4);

    // 프로젝트 데이터 구성 - 최소한 컨트랙트 이름은 항상 포함
    const projectData: ProjectData = {
      name: projectName,
      creator: creator || undefined,
      image: projectImage,
      description: description,
      floorPrice: collectionStats.floorPrice > 0 ? collectionStats.floorPrice : undefined,
      items: contractData.totalSupply > 0 ? contractData.totalSupply : undefined,
      totalVolume: collectionStats.volume24h > 0 ? collectionStats.volume24h : undefined,
      listedPercent:
        collectionStats.listedCount > 0 && contractData.totalSupply > 0
          ? (collectionStats.listedCount / contractData.totalSupply) * 100
          : undefined,
      symbol: ('symbol' in contractData ? contractData.symbol : undefined) || undefined,
    };

    // 최소한 이름이라도 있으면 반환
    if (projectData.name) {
      // collections 테이블 업데이트 제거 (404 에러 방지 - 테이블이 존재하지 않음)
      return projectData;
    }

    return null;
  } catch (error) {
    return null;
  }
}

/**
 * 제작자 정보 가져오기
 * 1. 알려진 제작자 매핑 확인
 * 2. NFT 메타데이터에서 추출 시도 (여러 tokenId 시도)
 * 3. 기본값 사용
 */
async function getCreatorInfo(
  contractAddress: string,
  blockchain: BlockchainType
): Promise<string | undefined> {
  // 1. 알려진 제작자 매핑 확인
  const knownCreator = knownCreators[contractAddress.toLowerCase()];
  if (knownCreator) {
    return knownCreator;
  }

  // 2. NFT 메타데이터에서 추출 시도 (여러 tokenId 시도)
  const tokenIdsToTry = ['0', '1', '2', '3', '10', '100'];
  for (const tokenId of tokenIdsToTry) {
    try {
      const metadata = await fetchNFTMetadata(contractAddress, tokenId, blockchain);
      if (metadata) {
        const meta = metadata as any;
        
        // 2-1. 직접적인 creator 필드 확인
        if (meta.creator && typeof meta.creator === 'string' && meta.creator.trim() !== '') {
          const creator = meta.creator.trim();
          if (creator !== 'Unknown' && !creator.toLowerCase().includes('hodl.wiki')) {
            return creator;
          }
        }
        
        // 2-2. artist 필드 확인
        if (meta.artist && typeof meta.artist === 'string' && meta.artist.trim() !== '') {
          const artist = meta.artist.trim();
          if (artist !== 'Unknown' && !artist.toLowerCase().includes('hodl.wiki')) {
            return artist;
          }
        }
        
        // 2-3. created_by 필드 확인
        if (meta.created_by && typeof meta.created_by === 'string' && meta.created_by.trim() !== '') {
          const createdBy = meta.created_by.trim();
          if (createdBy !== 'Unknown' && !createdBy.toLowerCase().includes('hodl.wiki')) {
            return createdBy;
          }
        }

        // 2-4. properties에서 제작자 찾기
        if (meta.properties) {
          if (meta.properties.creator && typeof meta.properties.creator === 'string') {
            const creator = meta.properties.creator.trim();
            if (creator && creator !== 'Unknown' && !creator.toLowerCase().includes('hodl.wiki')) {
              return creator;
            }
          }
          if (meta.properties.artist && typeof meta.properties.artist === 'string') {
            const artist = meta.properties.artist.trim();
            if (artist && artist !== 'Unknown' && !artist.toLowerCase().includes('hodl.wiki')) {
              return artist;
            }
          }
        }
        
        // 2-5. attributes 배열에서 creator 찾기
        if (meta.attributes && Array.isArray(meta.attributes)) {
          for (const attr of meta.attributes) {
            if (attr && typeof attr === 'object') {
              const traitType = String(attr.trait_type || attr.traitType || '').toLowerCase();
              const value = String(attr.value || '');
              
              if ((traitType === 'creator' || traitType === 'artist' || traitType === 'created by') && 
                  value && value.trim() !== '' && value !== 'Unknown' && !value.toLowerCase().includes('hodl.wiki')) {
                return value.trim();
              }
            }
          }
        }

        // 2-6. description에서 제작자 찾기 (더 다양한 패턴)
        if (meta.description) {
          const desc = String(meta.description);
          const descLower = desc.toLowerCase();
          
          // 알려진 제작자 패턴
          if (descLower.includes('yuga labs') || descLower.includes('yugalabs')) {
            return 'Yuga Labs';
          }
          
          // 다양한 패턴 매칭
          const patterns = [
            /created by\s+([^.\n,]+)/i,
            /artist[:\s]+([^.\n,]+)/i,
            /creator[:\s]+([^.\n,]+)/i,
            /by\s+([^.\n,]+)/i,
            /@(\w+)/,  // Twitter handle
          ];
          
          for (const pattern of patterns) {
            const match = desc.match(pattern);
            if (match && match[1]) {
              const foundCreator = match[1].trim();
              if (foundCreator && 
                  foundCreator.length > 2 && 
                  foundCreator !== 'Unknown' && 
                  !foundCreator.toLowerCase().includes('hodl.wiki') &&
                  !foundCreator.toLowerCase().includes('community')) {
                return foundCreator;
              }
            }
          }
        }
        
        // 2-7. collection 정보에서 찾기
        if (meta.collection) {
          const collection = meta.collection;
          if (typeof collection === 'object' && collection.creator) {
            const creator = String(collection.creator).trim();
            if (creator && creator !== 'Unknown' && !creator.toLowerCase().includes('hodl.wiki')) {
              return creator;
            }
          }
        }
      }
    } catch (e) {
      // 다음 tokenId 시도
      continue;
    }
  }

  // 3. 컨트랙트 deployer 확인 (첫 번째 NFT owner 확인)
  try {
    const { fetchNFTOwner } = await import('./contractUtils');
    const firstOwner = await fetchNFTOwner(contractAddress, '0', blockchain).catch(() => null) ||
                       await fetchNFTOwner(contractAddress, '1', blockchain).catch(() => null);
    
    if (firstOwner && firstOwner !== 'Unknown' && !firstOwner.toLowerCase().includes('hodl.wiki')) {
      // 주소를 축약형으로 표시 (또는 ENS 이름 확인)
      return `${firstOwner.slice(0, 6)}...${firstOwner.slice(-4)}`;
    }
  } catch (e) {
    // 무시
  }

  // 4. 제작자 정보를 찾지 못한 경우 undefined 반환 (표시하지 않음)
  return undefined;
}

/**
 * 프로젝트 이미지 가져오기 (썸네일/상징 이미지)
 * 우선순위:
 * 1. Supabase 캐시에서 첫 번째 NFT 이미지
 * 2. 여러 tokenId 병렬 시도 (첫 번째 성공한 것 즉시 반환)
 * 3. IPFS CDN을 통한 최적화된 이미지 URL
 */
async function getProjectImage(
  contractAddress: string,
  blockchain: BlockchainType
): Promise<string | undefined> {
  // 1. Supabase에서 캐시된 이미지 확인 (가장 빠름)
  try {
    const { supabase } = await import('./supabaseClient');
    const { data } = await supabase
      .from('nfts')
      .select('image')
      .eq('contract_address', contractAddress.toLowerCase())
      .not('image', 'is', null)
      .limit(1)
      .maybeSingle();
    
    if (data?.image) {
      // IPFS URL을 즉시 gateway URL로 변환
      let imageUrl = data.image;
      if (imageUrl.startsWith('ipfs://')) {
        const hash = imageUrl.replace('ipfs://', '').split('/')[0];
        imageUrl = `https://gateway.pinata.cloud/ipfs/${hash}`;
      }
      
      // 이미지가 유효한지 빠르게 확인 (HEAD 요청)
      try {
        const response = await fetch(imageUrl, { method: 'HEAD', signal: AbortSignal.timeout(2000) });
        if (response.ok) {
          return imageUrl;
        }
      } catch {
        // HEAD 실패 시에도 URL은 반환 (이미지 컴포넌트에서 처리)
      }
      
      // 유효성 확인 실패해도 URL 반환 (이미지 컴포넌트의 fallback 처리)
      return imageUrl;
    }
  } catch (e) {
    // Supabase 실패 시 다음 방법 시도
  }
  
  // 2. 여러 tokenId 병렬 시도 (첫 번째 성공한 것 즉시 반환)
  const tokenIdsToTry = ['1', '0', '2', '3'];
  
  // Promise.race를 사용하여 첫 번째 성공한 이미지를 즉시 반환
  const imagePromises = tokenIdsToTry.map(async (tokenId) => {
    try {
      const metadata = await Promise.race([
        fetchNFTMetadata(contractAddress, tokenId, blockchain),
        new Promise<null>((_, reject) => 
          setTimeout(() => reject(new Error('timeout')), 3000)
        )
      ]);
      
      if (metadata && metadata.image) {
        // IPFS URL을 즉시 gateway URL로 변환 (빠른 표시)
        let imageUrl = metadata.image;
        if (imageUrl.startsWith('ipfs://')) {
          const hash = imageUrl.replace('ipfs://', '').split('/')[0];
          imageUrl = `https://gateway.pinata.cloud/ipfs/${hash}`;
        }
        
        // CDN 최적화는 백그라운드에서 수행 (블로킹 없음)
        getIPFSImageUrl(metadata.image, {
          timeout: 2000,
          useCache: cdnConfig.useCache,
        }).catch(() => {
          // 실패해도 무시 (이미 기본 gateway URL 반환됨)
        });
        
        return imageUrl;
      }
    } catch (e) {
      // 다음 tokenId 시도
    }
    return null;
  });
  
  // 첫 번째로 성공한 이미지를 즉시 반환
  const results = await Promise.allSettled(imagePromises);
  for (const result of results) {
    if (result.status === 'fulfilled' && result.value) {
      return result.value;
    }
  }
  
  return undefined;
}

/**
 * 프로젝트 설명 가져오기
 * 여러 tokenId를 시도해서 첫 번째로 성공한 NFT의 description을 프로젝트 설명으로 사용
 */
async function getProjectDescription(
  contractAddress: string,
  blockchain: BlockchainType
): Promise<string | undefined> {
  // 여러 tokenId 시도
  const tokenIdsToTry = ['0', '1', '2', '3', '10', '100'];
  for (const tokenId of tokenIdsToTry) {
    try {
      const metadata = await fetchNFTMetadata(contractAddress, tokenId, blockchain);
      if (metadata && metadata.description) {
        return metadata.description;
      }
    } catch (e) {
      // 다음 tokenId 시도
      continue;
    }
  }
  return undefined;
}

