/**
 * Supabase에서 컬렉션 데이터 가져오기
 * nfts 테이블에서 집계하여 컬렉션 정보 생성
 */

import { supabase } from './supabaseClient';
import { getIPFSImageUrl } from './ipfsCDN';
import { CollectionData } from '../hooks/useCollectionData';
import { DEFAULT_FALLBACK } from './imagePlaceholder';
import { collectionsConfig } from '../config/projectConfig';

// 배치 조회를 위한 캐시
const batchCache = new Map<string, { data: any; timestamp: number }>();
const BATCH_CACHE_TTL = 30 * 1000; // 30초 캐시

/**
 * 여러 컬렉션의 첫 번째 NFT를 한 번에 가져오기 (배치 조회)
 */
async function loadFirstNFTsBatch(contractAddresses: string[]): Promise<Map<string, any>> {
  const cacheKey = contractAddresses.sort().join(',');
  const cached = batchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < BATCH_CACHE_TTL) {
    return cached.data;
  }

  try {
    const lowerAddresses = contractAddresses.map(addr => addr.toLowerCase());
    
    // 한 번에 모든 컬렉션의 첫 번째 NFT 가져오기
    const { data: nfts, error } = await supabase
      .from('nfts')
      .select('contract_address, name, image, metadata')
      .in('contract_address', lowerAddresses)
      .order('contract_address')
      .order('token_id', { ascending: true })
      .limit(1000); // 충분히 큰 제한

    if (error || !nfts) {
      return new Map();
    }

    // 각 contract_address별로 첫 번째 NFT만 선택
    const firstNFTMap = new Map<string, any>();
    const seen = new Set<string>();
    
    for (const nft of nfts) {
      const addr = nft.contract_address.toLowerCase();
      if (!seen.has(addr)) {
        seen.add(addr);
        firstNFTMap.set(addr, nft);
      }
    }

    const result = firstNFTMap;
    batchCache.set(cacheKey, { data: result, timestamp: Date.now() });
    return result;
  } catch (error) {
    return new Map();
  }
}

/**
 * Supabase에서 컬렉션 정보 가져오기
 */
export async function loadCollectionDataFromSupabase(
  contractAddress: string,
  blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora'
): Promise<CollectionData | null> {
  try {
    const lowerAddress = contractAddress.toLowerCase();

    // collections 테이블 조회 제거 (404 에러 방지 - 테이블이 존재하지 않음)
    let collectionFromTable: { name?: string; image_url?: string; total_supply?: number } | null = null;

    // 1. 해당 컨트랙트의 첫 번째 NFT 가져오기 (타임아웃 200ms)
    const nftPromise = supabase
      .from('nfts')
      .select('name, image, metadata')
      .eq('contract_address', lowerAddress)
      .limit(1)
      .maybeSingle();
    
    const timeoutPromise = new Promise<{ data: null; error: { message: string } }>((resolve) => 
      setTimeout(() => resolve({ data: null, error: { message: 'Supabase timeout' } }), 200)
    );
    
    const result = await Promise.race([nftPromise, timeoutPromise]);
    const { data: firstNFT, error: nftError } = result;

    if (nftError || !firstNFT) {
      // NFT가 없어도 collections 테이블에 데이터가 있으면 반환
      if (collectionFromTable) {
        return {
          id: contractAddress,
          name: collectionFromTable.name || contractAddress.slice(0, 6) + '...' + contractAddress.slice(-4),
          image: collectionFromTable.image_url || DEFAULT_FALLBACK,
          floorPrice: 0,
          volume24h: 0,
          change24h: 0,
          listedCount: 0,
          totalSupply: collectionFromTable.total_supply || 0,
          dormantDays: 0,
          hasActivity24h: false,
          blockchain: blockchain || 'ethereum',
        };
      }
      return null;
    }

    // 2. 총 개수 가져오기 (collections 테이블의 total_supply만 사용)
    // nfts 테이블의 count는 사용하지 않음 (수집된 NFT만 저장되어 있어서 전체 supply를 나타내지 않음)
    // collections 테이블에 total_supply가 없으면 undefined로 두어서 온체인 데이터를 사용하도록 함
    let totalSupply = collectionFromTable?.total_supply;
    if (totalSupply === undefined || totalSupply === null) {
      // collections 테이블에 total_supply가 없으면 undefined 유지 (온체인 데이터 사용)
      totalSupply = undefined;
    }

    // 3. 컬렉션 이름 추출 (우선순위: collections 테이블 > 설정 파일 > NFT name > 메타데이터)
    const configMatch = collectionsConfig.find(c => c.id.toLowerCase() === lowerAddress);
    let collectionName: string | undefined = collectionFromTable?.name || configMatch?.name;

    // 3-2. 설정 파일에 없으면 NFT name에서 추출 (# 제거)
    if (!collectionName && firstNFT.name) {
      const nameWithoutTokenId = firstNFT.name.split('#')[0]?.trim();
      if (nameWithoutTokenId) {
        collectionName = nameWithoutTokenId;
      }
    }

    // 3-3. 메타데이터에서 컬렉션 이름 찾기
    if (!collectionName && firstNFT.metadata) {
      const metadata = firstNFT.metadata as any;
      collectionName = metadata.collection_name 
        || metadata.collectionName 
        || metadata.name;
    }

    // 4. 이미지 URL 처리 (우선순위: collections 테이블 > NFT 이미지)
    let imageUrl = collectionFromTable?.image_url || firstNFT.image || DEFAULT_FALLBACK;
    // IPFS URL을 즉시 gateway URL로 변환 (빠른 표시)
    if (imageUrl && imageUrl !== DEFAULT_FALLBACK) {
      if (imageUrl.startsWith('ipfs://')) {
        const hash = imageUrl.replace('ipfs://', '').split('/')[0];
        imageUrl = `https://gateway.pinata.cloud/ipfs/${hash}`;
      }
    }

    return {
      id: contractAddress,
      name: collectionName || contractAddress.slice(0, 6) + '...' + contractAddress.slice(-4),
      image: imageUrl,
      floorPrice: 0, // Supabase에서는 가격 정보를 가져올 수 없음
      volume24h: 0,
      change24h: 0,
      listedCount: 0,
      totalSupply: totalSupply ?? 0, // collections 테이블에 total_supply가 없으면 0 (온체인 데이터로 덮어씌워짐)
      dormantDays: 0,
      hasActivity24h: false,
      blockchain: blockchain || 'ethereum',
    };
  } catch (error: any) {
    return null;
  }
}

/**
 * 여러 컬렉션의 데이터를 배치로 가져오기
 */
export async function loadCollectionDataBatch(
  contractAddresses: string[],
  blockchains?: Map<string, 'ethereum' | 'kaia' | 'terra' | 'zora'>
): Promise<Map<string, CollectionData | null>> {
  const results = new Map<string, CollectionData | null>();
  
  if (contractAddresses.length === 0) {
    return results;
  }

  try {
    // 배치로 첫 번째 NFT들 가져오기
    const firstNFTsMap = await loadFirstNFTsBatch(contractAddresses);
    
    // 각 컬렉션별로 데이터 구성
    for (const contractAddress of contractAddresses) {
      const lowerAddress = contractAddress.toLowerCase();
      const blockchain = blockchains?.get(contractAddress);
      const firstNFT = firstNFTsMap.get(lowerAddress);
      
      if (!firstNFT) {
        results.set(contractAddress, null);
        continue;
      }

      // 컬렉션 이름 추출
      const configMatch = collectionsConfig.find(c => c.id.toLowerCase() === lowerAddress);
      let collectionName: string | undefined = configMatch?.name;

      if (!collectionName && firstNFT.name) {
        const nameWithoutTokenId = firstNFT.name.split('#')[0]?.trim();
        if (nameWithoutTokenId) {
          collectionName = nameWithoutTokenId;
        }
      }

      if (!collectionName && firstNFT.metadata) {
        const metadata = firstNFT.metadata as any;
        collectionName = metadata.collection_name 
          || metadata.collectionName 
          || metadata.name;
      }

      // 이미지 URL 처리
      let imageUrl = firstNFT.image || DEFAULT_FALLBACK;
      if (imageUrl && imageUrl !== DEFAULT_FALLBACK) {
        if (imageUrl.startsWith('ipfs://')) {
          const hash = imageUrl.replace('ipfs://', '').split('/')[0];
          imageUrl = `https://dweb.link/ipfs/${hash}`;
        }
      }

      results.set(contractAddress, {
        id: contractAddress,
        name: collectionName || contractAddress.slice(0, 6) + '...' + contractAddress.slice(-4),
        image: imageUrl,
        floorPrice: 0,
        volume24h: 0,
        change24h: 0,
        listedCount: 0,
        totalSupply: 0,
        dormantDays: 0,
        hasActivity24h: false,
        blockchain: blockchain || 'ethereum',
      });
    }
  } catch (error) {
    // 에러 발생 시 모든 컬렉션에 null 반환
    for (const contractAddress of contractAddresses) {
      results.set(contractAddress, null);
    }
  }

  return results;
}

