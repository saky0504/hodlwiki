/**
 * 공통 컬렉션 데이터 훅
 * 여러 페이지에서 같은 컬렉션 데이터를 공유하고 캐싱합니다.
 */

import { useState, useEffect } from 'react';
import { fetchContractData, fetchCollectionStats } from '../utils/contractUtils';
import { getIPFSImageUrl } from '../utils/ipfsCDN';
import { fetchNFTMetadata } from '../utils/contractUtils';
import { collectionsConfig } from '../config/projectConfig';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';
import { cdnConfig } from '../config/projectConfig';
import { inferBlockchain } from '../utils/commonResources';
import { loadCollectionDataFromSupabase } from '../utils/loadCollectionDataFromSupabase';

export interface CollectionData {
  id: string;
  name: string;
  image: string;
  floorPrice: number;
  volume24h: number;
  change24h: number;
  listedCount: number;
  totalSupply: number;
  dormantDays: number;
  hasActivity24h?: boolean; // 24시간 내 거래 내역이 있는지
  blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora';
}

// 전역 캐시 (컴포넌트 간 공유)
const collectionCache = new Map<string, {
  data: CollectionData;
  timestamp: number;
}>();

const CACHE_TTL = 5 * 60 * 1000; // 5분 캐시

/**
 * 컬렉션 데이터 가져오기 (캐시 포함)
 */
async function loadCollectionData(contractAddress: string, blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora'): Promise<CollectionData | null> {
  // 캐시 확인
  const cached = collectionCache.get(contractAddress);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    const actualBlockchain = blockchain || inferBlockchain(contractAddress);
    
    // 설정 파일에서 컬렉션 정보 확인 (이름 우선 사용)
    const configMatch = collectionsConfig.find(c => c.id.toLowerCase() === contractAddress.toLowerCase());
    
    // 1. 먼저 Supabase에서 확인 (빠른 로드, 타임아웃 200ms)
    // 초기 로딩 시에는 Supabase만 확인하고, 실패하면 null 반환 (온체인 호출 안 함)
    let supabaseData: CollectionData | null = null;
    try {
      supabaseData = await Promise.race([
        loadCollectionDataFromSupabase(contractAddress, actualBlockchain),
        new Promise<null>((_, reject) => 
          setTimeout(() => reject(new Error('Supabase timeout')), 200)
        ),
      ]) as CollectionData | null;
    } catch (e) {
      // Supabase 조회 실패 시 null 반환 (온체인 호출 안 함, 초기 로딩 빠르게)
      return null;
    }
    
    if (supabaseData) {
      // Supabase에 데이터가 있으면 즉시 반환
      const mergedData: CollectionData = {
        ...supabaseData,
        name: supabaseData.name,
      };

      // 캐시에 저장
      collectionCache.set(contractAddress, {
        data: mergedData,
        timestamp: Date.now(),
      });

      // 백그라운드에서 RPC 통계 업데이트는 30초 후에 처리 (초기 로딩 방해 안 함)
      setTimeout(() => {
        Promise.all([
          fetchContractData(contractAddress, actualBlockchain).catch(() => null),
          fetchCollectionStats(contractAddress, actualBlockchain).catch(() => null),
        ]).then(([contractData, stats]) => {
          if (contractData || stats) {
            const updated: CollectionData = {
              ...mergedData,
              floorPrice: stats?.floorPrice || mergedData.floorPrice,
              volume24h: stats?.volume24h || mergedData.volume24h,
              change24h: stats?.change24h || mergedData.change24h,
              listedCount: stats?.listedCount || mergedData.listedCount,
              totalSupply: contractData?.totalSupply || mergedData.totalSupply,
              dormantDays: stats?.dormantDays !== undefined ? stats.dormantDays : mergedData.dormantDays,
              hasActivity24h: stats?.hasActivity24h !== undefined ? stats.hasActivity24h : mergedData.hasActivity24h,
            };
            collectionCache.set(contractAddress, {
              data: updated,
              timestamp: Date.now(),
            });
          }
        }).catch(() => {
          // 백그라운드 업데이트 실패해도 무시
        });
      }, 30000); // 30초 후 백그라운드 업데이트

      return mergedData;
    }
    
    // 2. Supabase에 없으면 null 반환 (온체인 호출 안 함, 초기 로딩 빠르게)
    // 컨트랙트 데이터와 통계 병렬로 가져오기
    const [contractData, collectionStats] = await Promise.all([
      fetchContractData(contractAddress, actualBlockchain),
      fetchCollectionStats(contractAddress, actualBlockchain),
    ]);

    // 이미지 가져오기 (첫 번째 NFT에서)
    let thumbnailImage = DEFAULT_FALLBACK;
    const tokenIdsToTry = ['1', '0', '2', '3', '10', '100'];
    
    for (const tokenId of tokenIdsToTry) {
      try {
        const nft = await fetchNFTMetadata(contractAddress, tokenId, actualBlockchain);
        if (nft && nft.image) {
          const workingImageUrl = await getIPFSImageUrl(nft.image, {
            timeout: cdnConfig.defaultImageTimeout,
            useCache: cdnConfig.useCache,
          });
          if (workingImageUrl) {
            thumbnailImage = workingImageUrl;
            break;
          }
        }
      } catch (e) {
        // 다음 tokenId 시도
        continue;
      }
    }

    // 컬렉션 이름 우선순위: 컨트랙트 이름(온체인) > 설정 파일 > 주소 축약형
    // 온체인 데이터가 가장 정확하므로 우선 사용
    const finalName = contractData.name || configMatch?.name || contractAddress.slice(0, 6) + '...' + contractAddress.slice(-4);
    
    const collectionData: CollectionData = {
      id: contractAddress,
      name: finalName,
      image: thumbnailImage,
      floorPrice: collectionStats.floorPrice > 0 ? collectionStats.floorPrice : 0,
      volume24h: collectionStats.volume24h > 0 ? collectionStats.volume24h : 0,
      change24h: collectionStats.change24h !== 0 ? collectionStats.change24h : 0,
      listedCount: collectionStats.listedCount > 0 ? collectionStats.listedCount : 0,
      totalSupply: contractData.totalSupply > 0 ? contractData.totalSupply : 0, // Will be improved with NFT metadata checking
      dormantDays: collectionStats.dormantDays !== undefined ? collectionStats.dormantDays : 0,
      hasActivity24h: collectionStats.hasActivity24h !== undefined ? collectionStats.hasActivity24h : false,
      blockchain: actualBlockchain,
    };

    // 캐시에 저장
    collectionCache.set(contractAddress, {
      data: collectionData,
      timestamp: Date.now(),
    });

    return collectionData;
  } catch (error) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn(`Failed to load collection data for ${contractAddress}:`, error);
    }
    return null;
  }
}

/**
 * 모든 컬렉션 데이터 가져오기 (배치 처리로 동시 요청 제한)
 */
export async function loadAllCollections(): Promise<CollectionData[]> {
  const collections: CollectionData[] = [];

  // 설정 파일에서 가져온 컬렉션들
  const configs = collectionsConfig.filter(config => 
    config.id.startsWith('0x') && config.id.length === 42
  );

  // 배치 처리: 한 번에 최대 3개씩만 처리하여 동시 요청 제한
  const BATCH_SIZE = 3;
  const results: (CollectionData | null)[] = [];
  
  for (let i = 0; i < configs.length; i += BATCH_SIZE) {
    const batch = configs.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map(config => 
        loadCollectionData(config.id, config.blockchain)
      )
    );
    results.push(...batchResults);
  }

  // 결과 처리: 성공한 것은 그대로 사용, 실패한 것은 설정 파일 기본값 사용
  results.forEach((data, index) => {
    const config = configs[index];
    if (data) {
      // 데이터가 있으면 그대로 사용 (이미 loadCollectionData에서 on-chain 이름 우선순위 적용됨)
      collections.push(data);
    } else {
      // 실패한 경우 설정 파일 기본값 사용
      collections.push({
        id: config.id,
        name: config.name || (config.id.length > 20 ? `${config.id.slice(0, 6)}...${config.id.slice(-4)}` : config.id),
        image: DEFAULT_FALLBACK,
        floorPrice: config.floorPrice || 0,
        volume24h: config.volume24h || 0,
        change24h: config.change24h || 0,
        listedCount: config.listedCount || 0,
        totalSupply: config.totalSupply || 0,
        dormantDays: config.dormantDays || 0,
        hasActivity24h: false,
        blockchain: config.blockchain,
      });
    }
  });

  return collections;
}

/**
 * 컬렉션 데이터 훅
 * 여러 페이지에서 같은 데이터를 공유합니다.
 */
export function useCollectionData() {
  // 초기값으로 설정 파일의 기본 컬렉션 데이터 사용 (즉시 표시)
  const initialCollections: CollectionData[] = collectionsConfig
    .filter(config => config.id.startsWith('0x') && config.id.length === 42)
    .map(config => ({
      id: config.id,
      name: config.name || (config.id.length > 20 ? `${config.id.slice(0, 6)}...${config.id.slice(-4)}` : config.id),
      image: DEFAULT_FALLBACK,
      floorPrice: config.floorPrice || 0,
      volume24h: config.volume24h || 0,
      change24h: config.change24h || 0,
      listedCount: config.listedCount || 0,
      totalSupply: config.totalSupply || 0,
      dormantDays: config.dormantDays || 0,
      hasActivity24h: false,
      blockchain: config.blockchain,
    }));

  const [collections, setCollections] = useState<CollectionData[]>(initialCollections);
  const [loading, setLoading] = useState(false); // 초기 로딩은 false (설정 파일 기본값 즉시 표시)

  useEffect(() => {
    // 초기 로딩은 설정 파일 기본값을 즉시 표시하고,
    // 데이터는 백그라운드에서 배치로 로드
    const fetchCollections = async () => {
      // 설정 파일 기본값은 이미 표시됨 (initialCollections)
      const configs = collectionsConfig.filter(config => 
        config.id.startsWith('0x') && config.id.length === 42
      );

      if (configs.length === 0) {
        return;
      }

      try {
        // 배치로 Supabase에서 데이터 가져오기 (한 번에 모든 컬렉션)
        const { loadCollectionDataBatch } = await import('../utils/loadCollectionDataFromSupabase');
        const blockchainsMap = new Map<string, 'ethereum' | 'kaia' | 'terra' | 'zora'>();
        configs.forEach(config => {
          if (config.blockchain) {
            blockchainsMap.set(config.id, config.blockchain);
          }
        });

        const contractAddresses = configs.map(c => c.id);
        const batchResults = await loadCollectionDataBatch(contractAddresses, blockchainsMap);

        // 배치 결과로 UI 업데이트
        setCollections(prev => {
          const updated = [...prev];
          batchResults.forEach((data, contractAddress) => {
            if (data) {
              const index = updated.findIndex(c => c.id.toLowerCase() === contractAddress.toLowerCase());
              if (index >= 0) {
                updated[index] = data;
              }
            }
          });
          return updated;
        });
      } catch (e) {
        // 배치 실패 시 개별 호출로 폴백 (하지만 호출 수 최소화)
        // 개별 호출은 하지 않음 (너무 많은 호출 발생)
      }
    };

    // 백그라운드에서 배치 로드 시작 (초기 표시는 블로킹하지 않음)
    fetchCollections();
  }, []);

  return { collections, loading };
}

/**
 * 개별 컬렉션 데이터 가져오기
 */
export function useSingleCollection(contractAddress: string, blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora') {
  const [collection, setCollection] = useState<CollectionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCollection = async () => {
      setLoading(true);
      try {
        const data = await loadCollectionData(contractAddress, blockchain);
        setCollection(data);
      } catch (error) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error(`Failed to load collection ${contractAddress}:`, error);
        }
        setCollection(null);
      } finally {
        setLoading(false);
      }
    };

    if (contractAddress) {
      fetchCollection();
    }
  }, [contractAddress, blockchain]);

  return { collection, loading };
}

