import { useQuery } from '@tanstack/react-query';
import { fetchContractData } from '../utils/contractUtils';

/**
 * 컨트랙트 데이터를 가져오는 hook (TanStack Query 캐싱 적용)
 */
export function useContractData(
  contractAddress: string | null,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum',
  enabled: boolean = true
) {
  return useQuery({
    queryKey: ['contract-data', contractAddress, blockchain],
    queryFn: () => {
      if (!contractAddress) return null;
      return fetchContractData(contractAddress, blockchain);
    },
    enabled: enabled && !!contractAddress,
    staleTime: Infinity, // 컨트랙트 데이터는 거의 변하지 않음
  });
}

