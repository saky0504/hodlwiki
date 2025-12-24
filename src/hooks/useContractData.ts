import { useQuery } from '@tanstack/react-query';
import { fetchContractData } from '../utils/contractUtils';

type SupportedBlockchain = 'ethereum' | 'kaia' | 'terra' | 'zora';

async function fetchContractDataWithSupabaseCache(
  contractAddress: string,
  blockchain: SupportedBlockchain,
) {
  const normalizedAddress = contractAddress.toLowerCase();

  // Supabase collections 테이블 조회 제거 - 404 에러 방지
  // 블록체인에서 직접 조회
  const onChainData = await fetchContractData(contractAddress, blockchain);
  return onChainData;
}

/**
 * 컨트랙트 데이터를 가져오는 hook (TanStack Query 캐싱 + Supabase 캐시 우선)
 */
export function useContractData(
  contractAddress: string | null,
  blockchain: SupportedBlockchain = 'ethereum',
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['contract-data', contractAddress, blockchain],
    queryFn: () => {
      if (!contractAddress) return null;
      return fetchContractDataWithSupabaseCache(contractAddress, blockchain);
    },
    enabled: enabled && !!contractAddress,
    staleTime: Infinity, // 컨트랙트 데이터는 거의 변하지 않음
  });
}

