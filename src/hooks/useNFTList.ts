/**
 * NFT 목록을 가져오는 훅
 * TanStack Query를 사용하여 페이지네이션 및 캐싱 관리
 */

import { useQuery } from '@tanstack/react-query';
import { fetchNFTsFromSupabase } from '../utils/supabaseUtils';
import { fetchNFTMetadata } from '../utils/contractUtils';
import { getIPFSImageUrl } from '../utils/ipfsCDN';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';
import type { BlockchainType } from '../config/projectConfig';
import type { SupabaseNFT } from '../utils/supabaseClient';

export interface NFTItem {
  tokenId: string;
  name: string;
  image: string;
  price?: number;
  lastSale?: number;
  traits: Record<string, string>;
}

const ITEMS_PER_PAGE = 40;

// Supabase NFT를 NFTItem으로 변환
function supabaseRowToNFT(row: SupabaseNFT): NFTItem {
  const metadata = row.metadata;
  const traits: Record<string, string> = {};
  if (metadata && metadata.attributes && Array.isArray(metadata.attributes)) {
    metadata.attributes.forEach((attr: any) => {
      if (attr.trait_type && attr.value !== undefined) {
        traits[attr.trait_type] = String(attr.value);
      }
    });
  }
  return {
    tokenId: row.token_id,
    name: row.name,
    image: row.image || DEFAULT_FALLBACK,
    price: undefined,
    lastSale: undefined,
    traits,
  };
}

/**
 * NFT 목록을 가져오는 훅 (Supabase 우선, Fallback으로 컨트랙트 직접 조회)
 * @param projectId 컨트랙트 주소
 * @param blockchain 블록체인 타입
 * @param page 페이지 번호 (0부터 시작)
 * @param enabled 쿼리 활성화 여부
 */
export function useNFTList(
  projectId: string | null,
  blockchain: BlockchainType = 'ethereum',
  page: number = 0,
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['nft-list', projectId, blockchain, page],
    queryFn: async () => {
      if (!projectId) return { nfts: [], hasMore: false, total: 0 };

      // 1. Supabase에서 먼저 조회
      try {
        const supaResult = await fetchNFTsFromSupabase(projectId, page * ITEMS_PER_PAGE, ITEMS_PER_PAGE);
        
        if (supaResult.nfts.length > 0) {
          // IPFS 이미지 CDN 처리
          const nftItems = await Promise.all(
            supaResult.nfts.map(async (row) => {
              const item = supabaseRowToNFT(row);
              // IPFS 이미지인 경우 CDN URL로 변환
              if (item.image && item.image !== DEFAULT_FALLBACK && (item.image.startsWith('ipfs://') || item.image.includes('/ipfs/'))) {
                try {
                  const cdnUrl = await getIPFSImageUrl(item.image, {
                    timeout: 5000,
                    useCache: true,
                  });
                  if (cdnUrl) {
                    item.image = cdnUrl;
                  }
                } catch (e) {
                  // 이미지 로딩 실패해도 계속 진행
                }
              }
              return item;
            })
          );

          return {
            nfts: nftItems,
            hasMore: supaResult.hasMore,
            total: supaResult.total,
          };
        }
      } catch (e) {
        // Supabase 실패 시 컨트랙트 직접 조회는 나중에 구현
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn('Supabase fetch failed, fallback to contract:', e);
        }
      }

      // 2. Fallback: 컨트랙트에서 직접 조회 (구현 필요 시 추가)
      return { nfts: [], hasMore: false, total: 0 };
    },
    enabled: enabled && !!projectId,
    staleTime: 2 * 60 * 1000, // 2분간 캐시 유지
    gcTime: 10 * 60 * 1000, // 10분간 메모리에 보관
  });
}


