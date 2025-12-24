/**
 * 개별 NFT 상세 정보를 가져오는 훅
 * TanStack Query를 사용하여 캐싱 및 자동 재요청 관리
 */

import { useQuery } from '@tanstack/react-query';
import { fetchNFTMetadata, fetchContractData, fetchNFTOwner, fetchNFTTransactionHistory } from '../utils/contractUtils';
import { getIPFSImageUrl } from '../utils/ipfsCDN';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';
import type { BlockchainType } from '../config/projectConfig';
import type { Transaction } from '../utils/contractUtils';

export interface NFTDetailData {
  name: string;
  collection: string;
  image: string;
  description?: string;
  owner: string;
  tokenId: string;
  contractAddress: string;
  tokenStandard: string;
  blockchain: string;
  traits: { category: string; value: string; rarity: number }[];
  transactions: Transaction[];
}

/**
 * NFT 상세 정보를 가져오는 훅
 * @param projectId 컨트랙트 주소
 * @param tokenId 토큰 ID
 * @param blockchain 블록체인 타입
 * @param enabled 쿼리 활성화 여부
 */
export function useNFTDetail(
  projectId: string | null,
  tokenId: string | null,
  blockchain: BlockchainType = 'ethereum',
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['nft-detail', projectId, tokenId, blockchain],
    queryFn: async () => {
      if (!projectId || !tokenId) return null;

      // 병렬로 메타데이터, 컨트랙트 데이터, 소유자 정보 가져오기
      const [metadata, contractData, ownerAddress] = await Promise.all([
        fetchNFTMetadata(projectId, tokenId, blockchain),
        fetchContractData(projectId, blockchain),
        fetchNFTOwner(projectId, tokenId, blockchain).catch(() => null),
      ]);

      // 이미지 URL 처리
      let imageUrl = DEFAULT_FALLBACK;
      if (metadata && metadata.image) {
        try {
          const workingUrl = await getIPFSImageUrl(metadata.image, {
            timeout: 5000,
            useCache: true,
          });
          if (workingUrl) {
            imageUrl = workingUrl;
          } else {
            // Fallback: IPFS URL 직접 변환
            imageUrl = metadata.image.startsWith('ipfs://') 
              ? metadata.image.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/')
              : metadata.image;
          }
        } catch {
          // 이미지 로딩 실패 시 기본 이미지 사용
        }
      }

      // Traits 처리
      const traits: { category: string; value: string; rarity: number }[] = [];
      if (metadata && metadata.attributes) {
        metadata.attributes.forEach((attr: any) => {
          if (attr.trait_type && attr.value) {
            traits.push({
              category: attr.trait_type,
              value: String(attr.value),
              rarity: Math.random() * 20, // 실제로는 컬렉션 전체 분석 필요
            });
          }
        });
      }

      // 컬렉션 이름 결정
      const collectionName = contractData.name || 'Unknown Collection';

      // 토큰 표준 결정
      let tokenStandard = blockchain === 'kaia' ? 'KIP-721' : 'ERC-721';
      if (contractData.contractType === 'ERC1155') {
        tokenStandard = blockchain === 'kaia' ? 'KIP-37' : 'ERC-1155';
      } else if (contractData.contractType === 'ERC721') {
        tokenStandard = blockchain === 'kaia' ? 'KIP-721' : 'ERC-721';
      }

      // 거래 내역 가져오기 (비동기, 실패해도 계속 진행)
      let transactions: Transaction[] = [];
      try {
        transactions = await fetchNFTTransactionHistory(projectId, tokenId, blockchain);
      } catch {
        // 거래 내역 실패는 무시
      }

      const result: NFTDetailData = {
        name: metadata?.name || `${collectionName} #${tokenId}`,
        collection: collectionName,
        image: imageUrl,
        description: metadata?.description,
        owner: ownerAddress || 'Unknown',
        tokenId: tokenId,
        contractAddress: projectId,
        tokenStandard: tokenStandard,
        blockchain: blockchain,
        traits: traits,
        transactions: transactions,
      };

      return result;
    },
    enabled: enabled && !!projectId && !!tokenId,
    staleTime: 5 * 60 * 1000, // 5분간 캐시 유지
    gcTime: 30 * 60 * 1000, // 30분간 메모리에 보관
  });
}


