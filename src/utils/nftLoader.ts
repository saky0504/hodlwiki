/**
 * NFT 로더 유틸리티
 * 실제 컨트랙트에서 NFT를 가져오고 IPFS CDN을 활용하여 이미지를 로드
 */

import { fetchNFTMetadata } from './contractUtils';
import { getIPFSImageUrl } from './ipfsCDN';
import { DEFAULT_FALLBACK } from './imagePlaceholder';

export interface NFTItem {
  tokenId: string;
  name: string;
  image: string; // IPFS URL (CDN에서 처리)
  price?: number;
  lastSale?: number;
  traits: Record<string, string>;
}

/**
 * 실제 컨트랙트에서 NFT를 가져오기 (IPFS CDN 사용)
 * totalSupply까지 모두 로드 가능 (스크롤 시 동적 로드)
 */
export async function loadNFTsFromContract(
  contractAddress: string,
  startTokenId: number,
  count: number,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora',
  projectName: string
): Promise<NFTItem[]> {
  const nfts: NFTItem[] = [];
  const BATCH_SIZE = 10; // 배치 크기 증가
  const batches = Math.ceil(count / BATCH_SIZE);

  for (let b = 0; b < batches; b++) {
    const batchStart = b * BATCH_SIZE;
    const batchCount = Math.min(BATCH_SIZE, count - batchStart);
    
    // 병렬로 배치 처리
    const promises = Array.from({ length: batchCount }, async (_, i) => {
      const tokenId = startTokenId + batchStart + i;
      try {
        const metadata = await fetchNFTMetadata(contractAddress, String(tokenId), blockchain);
        if (metadata) {
          const traits: Record<string, string> = {};
          if (metadata.attributes && Array.isArray(metadata.attributes)) {
            metadata.attributes.forEach((attr: any) => {
              if (attr.trait_type && attr.value !== undefined) {
                traits[attr.trait_type] = String(attr.value);
              }
            });
          }

          // IPFS CDN 사용 (캐싱 활성화) - 한번 받은 이미지는 캐시에서 즉시 반환
          let imageUrl = DEFAULT_FALLBACK;
          if (metadata.image && metadata.image.trim() !== '') {
            const workingUrl = await getIPFSImageUrl(metadata.image, {
              timeout: 8000,
              useCache: true, // CDN 캐싱 활성화
            });
            if (workingUrl) {
              imageUrl = workingUrl;
            }
          }

          return {
            tokenId: String(tokenId),
            name: metadata.name || `${projectName} #${tokenId}`,
            image: imageUrl,
            price: undefined, // 실제 마켓플레이스 API에서 가져와야 함
            lastSale: undefined, // 실제 마켓플레이스 API에서 가져와야 함
            traits,
          } as NFTItem;
        }
      } catch (error) {
        // NFT가 존재하지 않거나 로드 실패
        return null;
      }
      return null;
    });

    const results = await Promise.allSettled(promises);
    results.forEach((result) => {
      if (result.status === 'fulfilled' && result.value) {
        nfts.push(result.value);
      }
    });

    // 배치 간 딜레이 (rate limiting 방지)
    if (b < batches - 1) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  return nfts;
}

/**
 * NFT 이미지 URL을 IPFS CDN으로 로드
 * 캐싱된 이미지는 즉시 반환
 */
export async function loadNFTImage(ipfsUrl: string): Promise<string> {
  if (!ipfsUrl || ipfsUrl.trim() === '') {
    return DEFAULT_FALLBACK;
  }

  const url = await getIPFSImageUrl(ipfsUrl, {
    timeout: 8000,
    useCache: true, // CDN 캐싱 활성화
  });

  return url || DEFAULT_FALLBACK;
}








