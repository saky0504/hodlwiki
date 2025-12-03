import { useQuery } from '@tanstack/react-query';
import { fetchNFTMetadata, NFTMetadata } from '../utils/contractUtils';

/**
 * NFT 메타데이터를 가져오는 hook (TanStack Query 캐싱 적용)
 * 한 번 가져온 메타데이터는 새로고침 전까지 캐시에서 즉시 반환
 */
export function useNFTMetadata(
  contractAddress: string | null,
  tokenId: string | null,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum',
  enabled: boolean = true
) {
  return useQuery<NFTMetadata | null>({
    queryKey: ['nft-metadata', contractAddress, tokenId, blockchain],
    queryFn: () => {
      if (!contractAddress || !tokenId) return null;
      return fetchNFTMetadata(contractAddress, tokenId, blockchain);
    },
    enabled: enabled && !!contractAddress && !!tokenId,
    staleTime: Infinity, // NFT 메타데이터는 거의 변하지 않음
  });
}

