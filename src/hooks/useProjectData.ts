/**
 * 프로젝트(컬렉션) 데이터를 가져오는 훅
 * TanStack Query를 사용하여 캐싱 및 자동 재요청 관리
 */

import { useQuery } from '@tanstack/react-query';
import { loadProjectData } from '../utils/projectDataLoader';
import type { BlockchainType } from '../config/projectConfig';

export interface ProjectData {
  name?: string;
  creator?: string;
  image?: string;
  description?: string;
  floorPrice?: number;
  items?: number;
  totalVolume?: number;
  listedPercent?: number;
  symbol?: string;
}

/**
 * 프로젝트 데이터를 가져오는 훅
 * @param projectId 컨트랙트 주소
 * @param blockchain 블록체인 타입
 * @param enabled 쿼리 활성화 여부
 */
export function useProjectData(
  projectId: string | null,
  blockchain: BlockchainType = 'ethereum',
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['project-data', projectId, blockchain],
    queryFn: async () => {
      if (!projectId) return null;
      return await loadProjectData(projectId, blockchain);
    },
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000, // 5분간 캐시 유지
    gcTime: 30 * 60 * 1000, // 30분간 메모리에 보관
  });
}


