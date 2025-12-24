import { Star, Grid, List, ShoppingCart, ChevronDown, Globe, ExternalLink, Share2, ArrowUpDown, ArrowLeft, Search, ChevronUp } from 'lucide-react';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { fetchContractData, fetchNFTMetadata, NFTMetadata } from '../utils/contractUtils';
import { SupabaseNFT } from '../utils/supabaseClient';
import { fetchNFTsFromSupabase } from '../utils/supabaseUtils';
import { BlockchainIcon } from './BlockchainIcon';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';
import { getIPFSImageUrl } from '../utils/ipfsCDN';
import { NFTImage } from './common/NFTImage';
import { inferBlockchain } from '../utils/commonResources';
import { cdnConfig, collectionsConfig } from '../config/projectConfig';

interface NFTItem {
  tokenId: string;
  name: string;
  image: string;
  price?: number;
  lastSale?: number;
  traits: Record<string, string>;
}

interface ProjectPageProps {
  projectId: string;
  onNavigateToNFT: (projectId: string, tokenId: string, blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora') => void;
  onBack?: () => void;
}

// Default project template
const defaultProject = {
  name: 'Unknown Collection',
  banner: undefined as string | undefined,
  floorPrice: 0,
  volume24h: 0,
  change24h: 0,
  listedCount: 0,
  totalSupply: 0,
  items: 0,
  owners: 0,
  image: DEFAULT_FALLBACK,
  contractAddress: '',
  blockchain: 'ethereum' as const,
  links: {
    website: undefined,
    twitter: undefined,
    discord: undefined,
    scope: undefined,
  },
};

// 하드코딩 제거 - 모든 데이터는 실제 컨트랙트에서 가져옵니다

// Helper to transform Supabase row to NFTItem
const supabaseRowToNFT = (row: SupabaseNFT): NFTItem => {
  const metadata = row.metadata;
  const traits: Record<string, string> = {};
  if (metadata && metadata.attributes && Array.isArray(metadata.attributes)) {
    metadata.attributes.forEach((attr: any) => {
      if (attr.trait_type && attr.value !== undefined) {
        traits[attr.trait_type] = String(attr.value);
      }
    });
  }
  
  // 이미지 URL 처리: IPFS URL을 즉시 gateway URL로 변환
  let imageUrl = row.image || DEFAULT_FALLBACK;
  if (imageUrl && imageUrl !== DEFAULT_FALLBACK) {
    if (imageUrl.startsWith('ipfs://')) {
      // ipfs://Qm... -> gateway URL
      const hash = imageUrl.replace('ipfs://', '').split('/')[0];
      imageUrl = `https://gateway.pinata.cloud/ipfs/${hash}`;
    } else if (imageUrl.includes('/ipfs/')) {
      // 이미 gateway URL 형식이면 그대로 사용
      // 필요시 다른 gateway로 변환 가능
    }
  }
  
  return {
    tokenId: row.token_id,
    name: row.name,
    image: imageUrl,
    price: undefined,
    lastSale: undefined,
    traits,
  };
};

// 실제 NFT를 컨트랙트에서 가져오기 (IPFS 데이터 사용)
const fetchRealNFTsFromContract = async (projectId: string, totalSupplyHint?: number, project?: any, blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora', startTokenId: number = 0): Promise<NFTItem[]> => {
  const projectDataItem = project || defaultProject;
  // totalSupplyHint가 0보다 크면 사용, 없으면 project.totalSupply 사용, 둘 다 없으면 최소값 사용하지 않고 실제로 존재하는 NFT만 가져오기
  const hint = typeof totalSupplyHint === 'number' && totalSupplyHint > 0
    ? totalSupplyHint
    : (typeof projectDataItem.totalSupply === 'number' && projectDataItem.totalSupply > 0
        ? projectDataItem.totalSupply
        : 0); // 0이면 실제 존재하는 NFT만 가져오기
  // totalSupply가 있으면 그만큼 생성, 없으면 실제 존재하는 NFT만 가져오기 (최대 10000개로 제한하여 성능 고려)
  const count = hint > 0 ? Math.min(Math.max(1, hint), 10000) : 100; // hint가 0이면 최대 100개까지만 시도
  
  // Try to fetch real NFT metadata for first few items
  const nfts: NFTItem[] = [];
  // 초기 로드 시 더 많은 NFT를 가져오기 (최소 20개, 최대 100개)
  // 페이지네이션 시에는 50개씩
  const isInitialLoad = startTokenId === 0;
  const MAX_REAL_FETCH = isInitialLoad 
    ? Math.min(Math.max(20, count), 100) // 초기 로드: 최소 20개, 최대 100개
    : Math.min(50, count); // 페이지네이션: 최대 50개
  const actualBlockchain = blockchain || projectDataItem.blockchain || 'ethereum';
  
  // Fetch real NFT data for first few items if contract address exists
  if (projectId.startsWith('0x') && projectId.length === 42) {
    // tokenId를 startTokenId부터 시작 (페이지네이션 지원)
    // 최소한 몇 개는 확실히 가져오기 위해 더 많은 시도
    const maxAttempts = isInitialLoad ? Math.max(MAX_REAL_FETCH, 50) : MAX_REAL_FETCH;
    for (let i = 0; i < maxAttempts && nfts.length < MAX_REAL_FETCH; i++) {
      const tokenId = String(startTokenId + i);
      try {
        const metadata = await fetchNFTMetadata(projectId, tokenId, actualBlockchain);
        if (metadata) {
          const traits: Record<string, string> = {};
          if (metadata.attributes && Array.isArray(metadata.attributes)) {
            metadata.attributes.forEach((attr: any) => {
              if (attr.trait_type && attr.value !== undefined) {
                traits[attr.trait_type] = String(attr.value);
              }
            });
          }
          
          // IPFS URL을 간단히 변환 (getIPFSImageUrl 호출 제거 - 너무 많은 호출 발생)
          let imageUrl = DEFAULT_FALLBACK;
          if (metadata.image && metadata.image.trim() !== '') {
            if (metadata.image.startsWith('ipfs://')) {
              const hash = metadata.image.replace('ipfs://', '').split('/')[0];
              imageUrl = `https://dweb.link/ipfs/${hash}`;
            } else if (metadata.image.includes('/ipfs/')) {
              imageUrl = metadata.image;
            } else {
              imageUrl = metadata.image;
            }
          }
          
          const isListed = Math.random() > 0.6;
          const hasLastSale = Math.random() > 0.3;
          nfts.push({
            tokenId,
            name: metadata.name || `${projectDataItem.name} #${tokenId}`,
            image: imageUrl,
            price: isListed ? (projectDataItem.floorPrice || 0) + (Math.random() * 10 - 5) : undefined,
            lastSale: hasLastSale ? (projectDataItem.floorPrice || 0) + (Math.random() * 10 - 5) : undefined,
            traits,
          });
        }
      } catch (error) {
        // Silent fail
      }
      // Small delay to avoid rate limiting
      if (i < maxAttempts - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }
  
  // 목업 데이터 제거 - 실제로 존재하는 NFT만 반환
  // Supabase나 컨트랙트에서 가져온 실제 데이터만 사용
  return nfts;
};


export function ProjectPage({ projectId, onNavigateToNFT, onBack }: ProjectPageProps) {
  // Create base project from projectId - recalculate when projectId changes
  // 하드코딩 제거 - 모든 데이터는 실제 컨트랙트에서 가져옵니다
  // 프로젝트 이름을 즉시 계산 - 설정 파일에서 먼저 확인
  const getProjectNameFromConfig = (id: string): string => {
    if (id.startsWith('0x') && id.length === 42) {
      const configItem = collectionsConfig.find((c) => c.id.toLowerCase() === id.toLowerCase());
      if (configItem?.name) {
        // eslint-disable-next-line no-console
        console.log('[ProjectPage] Found name in config:', configItem.name, 'for:', id);
        return configItem.name;
      }
      // eslint-disable-next-line no-console
      console.log('[ProjectPage] No config found for:', id, 'collectionsConfig length:', collectionsConfig.length);
    }
    const fallbackName = id.length > 20 ? `${id.slice(0, 6)}...${id.slice(-4)}` : id;
    // eslint-disable-next-line no-console
    console.log('[ProjectPage] Using fallback name:', fallbackName, 'for:', id);
    return fallbackName;
  };

  const getBlockchainFromConfig = (id: string): 'ethereum' | 'kaia' | 'terra' | 'zora' => {
    if (id.startsWith('0x') && id.length === 42) {
      const configItem = collectionsConfig.find((c) => c.id.toLowerCase() === id.toLowerCase());
      if (configItem?.blockchain) {
        return configItem.blockchain;
      }
      return inferBlockchain(id);
    }
    return 'ethereum';
  };

  // 프로젝트 이름을 즉시 계산하여 초기 상태에 설정
  // 이 함수는 컴포넌트 렌더링 시마다 호출되므로, 항상 최신 값을 반환
  const getInitialProjectName = (): string => {
    const name = getProjectNameFromConfig(projectId);
    // 이름이 비어있거나 기본값이면 설정 파일에서 다시 확인
    if (!name || name === 'Unknown Collection' || name === projectId) {
      const configItem = collectionsConfig.find((c) => c.id.toLowerCase() === projectId.toLowerCase());
      if (configItem?.name) {
        return configItem.name;
      }
    }
    return name || projectId.slice(0, 6) + '...' + projectId.slice(-4);
  };

  const initialProjectName = getInitialProjectName();
  const initialBlockchain = getBlockchainFromConfig(projectId);
  
  // 초기 상태를 즉시 설정 (설정 파일의 이름이 즉시 표시됨)
  const [project, setProject] = useState(() => ({
    ...defaultProject,
    name: initialProjectName, // 설정 파일의 이름을 즉시 표시
    contractAddress: projectId,
    blockchain: initialBlockchain,
    image: DEFAULT_FALLBACK,
    links: {
      ...defaultProject.links,
      scope: initialBlockchain === 'kaia' ? `https://kaiascan.io/address/${projectId}`
        : initialBlockchain === 'zora' ? `https://explore.zora.energy/address/${projectId}`
        : initialBlockchain === 'terra' ? `https://finder.terra.money/mainnet/address/${projectId}`
          : `https://etherscan.io/address/${projectId}`,
    },
  }));
  
  // 프로젝트 이름을 useMemo로 계산하여 항상 최신 값 유지 (project 선언 후)
  // 우선순위: collectionsConfig > project.name (온체인에서 가져온 값) > fallback
  const displayProjectName = useMemo(() => {
    // 1. 설정 파일에서 찾기 (우선순위 최상위)
    const configItem = collectionsConfig.find((c) => c.id.toLowerCase() === projectId.toLowerCase());
    if (configItem?.name) {
      return configItem.name;
    }
    // 2. 온체인에서 가져온 이름이 있고 유효하면 사용 (주소 축약형 제외)
    if (project.name && 
        project.name !== 'Unknown Collection' && 
        project.name !== projectId && 
        project.name.length > 3 &&
        !project.name.startsWith('0x') &&
        !project.name.includes('...')) {
      return project.name;
    }
    // 3. 마지막 fallback (주소 축약형)
    return projectId.length > 20 ? `${projectId.slice(0, 6)}...${projectId.slice(-4)}` : projectId;
  }, [projectId, project.name]);
  
  // projectId가 변경되면 즉시 프로젝트 이름 업데이트
  useEffect(() => {
    const newName = getInitialProjectName();
    const newBlockchain = getBlockchainFromConfig(projectId);
    setProject(prev => {
      // 이름이 비어있거나 기본값이면 무조건 업데이트
      if (!prev.name || prev.name === 'Unknown Collection' || prev.name === projectId || prev.name.length < 3) {
        return {
          ...prev,
          name: newName,
          contractAddress: projectId,
          blockchain: newBlockchain,
          links: {
            ...prev.links,
            scope: newBlockchain === 'kaia' ? `https://kaiascan.io/address/${projectId}`
              : newBlockchain === 'zora' ? `https://explore.zora.energy/address/${projectId}`
              : newBlockchain === 'terra' ? `https://finder.terra.money/mainnet/address/${projectId}`
                : `https://etherscan.io/address/${projectId}`,
          },
        };
      }
      // 이름이 이미 있으면 블록체인과 링크만 업데이트
      return {
        ...prev,
        contractAddress: projectId,
        blockchain: newBlockchain,
        links: {
          ...prev.links,
          scope: newBlockchain === 'kaia' ? `https://kaiascan.io/address/${projectId}`
            : newBlockchain === 'zora' ? `https://explore.zora.energy/address/${projectId}`
            : newBlockchain === 'terra' ? `https://finder.terra.money/mainnet/address/${projectId}`
              : `https://etherscan.io/address/${projectId}`,
        },
      };
    });
  }, [projectId]);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sweepMode, setSweepMode] = useState(false);
  const [selectedNFTs, setSelectedNFTs] = useState<Set<string>>(new Set());
  const [expandedTraits, setExpandedTraits] = useState<Set<string>>(new Set());
  const [selectedTraits, setSelectedTraits] = useState<Record<string, Set<string>>>({});
  const [priceRange, setPriceRange] = useState<{ min?: number; max?: number }>({});
  const [traitSearchQueries, setTraitSearchQueries] = useState<Record<string, string>>({});
  const [expandedFilterSections, setExpandedFilterSections] = useState<Set<string>>(new Set(['traits']));
  const [allNFTs, setAllNFTs] = useState<NFTItem[]>([]);
  const [displayedNFTs, setDisplayedNFTs] = useState<NFTItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [sortBy, setSortBy] = useState<'price' | 'lastSale' | 'tokenId' | 'none'>('none');
  const [dataSource, setDataSource] = useState<'supabase' | 'contract' | null>(null);
  const [loadMessage, setLoadMessage] = useState<string | null>(null);
  const [projectDescription, setProjectDescription] = useState<string | null>(null);
  const [projectCreator, setProjectCreator] = useState<string | null>(null);
  const ITEMS_PER_PAGE = 100; // 더 많은 아이템을 한 번에 로드하여 페이지네이션 개선

  // Extract unique trait categories and values from all NFTs
  const traitCategories = useMemo(() => {
    const categories = new Set<string>();
    allNFTs.forEach(nft => {
      Object.keys(nft.traits).forEach(category => {
        categories.add(category);
      });
    });
    return Array.from(categories).sort();
  }, [allNFTs]);

  // Extract trait values by category
  const traitValuesByCategory = useMemo(() => {
    const valuesByCategory: Record<string, Map<string, number>> = {};
    allNFTs.forEach(nft => {
      Object.entries(nft.traits).forEach(([category, value]) => {
        if (!valuesByCategory[category]) {
          valuesByCategory[category] = new Map();
        }
        const count = valuesByCategory[category].get(value) || 0;
        valuesByCategory[category].set(value, count + 1);
      });
    });
    return valuesByCategory;
  }, [allNFTs]);

  // Filter NFTs based on selected traits and price range
  const filteredNFTs = useMemo(() => {
    let filtered = [...allNFTs];
    
    // Filter by traits
    const selectedTraitKeys = Object.keys(selectedTraits).filter(key => selectedTraits[key] && selectedTraits[key].size > 0);
    if (selectedTraitKeys.length > 0) {
      filtered = filtered.filter(nft => {
        return selectedTraitKeys.every(category => {
          const selectedValues = selectedTraits[category];
          if (!selectedValues || selectedValues.size === 0) return true;
          const nftValue = nft.traits[category];
          return nftValue && selectedValues.has(nftValue);
        });
      });
    }
    
    // Filter by price range
    if (priceRange.min !== undefined && priceRange.min > 0) {
      filtered = filtered.filter(nft => nft.price !== undefined && nft.price >= priceRange.min!);
    }
    if (priceRange.max !== undefined && priceRange.max > 0) {
      filtered = filtered.filter(nft => nft.price !== undefined && nft.price <= priceRange.max!);
    }
    
    return filtered;
  }, [allNFTs, selectedTraits, priceRange]);

  // Load project & NFT data
  useEffect(() => {
    if (!projectId) return;
    
    const loadData = async () => {
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('[ProjectPage] loadData started for projectId:', projectId);
      }
      
      setLoading(true);
      
      // 타임아웃 설정: 30초 후에도 로딩이 끝나지 않으면 강제로 종료
      const loadingTimeout = setTimeout(() => {
        setLoading(false);
        setLoadMessage('로딩 시간이 초과되었습니다. 페이지를 새로고침해주세요.');
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn('[ProjectPage] Loading timeout after 30 seconds');
        }
      }, 30000);
      
      // baseProject는 이미 useEffect에서 설정되었으므로 여기서는 건너뜀
      
      if (projectId.startsWith('0x') && projectId.length === 42) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('[ProjectPage] Valid contract address, starting data fetch...');
        }
        let updatedProject = project; // 현재 상태를 기반으로 시작
        
        try {
          const blockchain = project.blockchain || 'ethereum';
          
          // 1. Supabase collections 테이블 조회 제거 - 404 에러 방지
          // collections 테이블이 없거나 접근할 수 없으므로 조회하지 않음
          // 프로젝트 이름은 설정 파일(collectionsConfig)에서 가져옴
          // supabaseCollectionData는 사용하지 않으므로 제거
          
          // 2. 공통 데이터 로더 사용 - CDN 연동 규칙 통일 (Supabase 캐시 포함)
          // 초기 로딩 시에는 RPC 호출을 지연하고, 설정 파일 기본값을 먼저 표시
          let projectData = null;
          
          // 3. 컨트랙트 데이터와 컬렉션 통계 가져오기
          // 초기 로딩 시에는 RPC 호출을 지연 (5초 후 백그라운드에서 호출)
          let contractData: { name: string; symbol?: string; totalSupply: number; contractType?: string } = { 
            name: '', 
            totalSupply: 0 
          };
          let collectionStats: { floorPrice: number; volume24h: number; change24h: number; listedCount: number; owners?: number } = { floorPrice: 0, volume24h: 0, change24h: 0, listedCount: 0 };
          
          // RPC 호출 완전 비활성화 (너무 많은 호출 발생)
          // Supabase에 데이터가 없으면 설정 파일 기본값만 사용
          const configItem = collectionsConfig.find((c) => c.id.toLowerCase() === projectId.toLowerCase());
          const finalProjectName = configItem?.name || projectId.slice(0, 6) + '...' + projectId.slice(-4);
          const configTotalSupply = configItem?.totalSupply || 0;
          
          // 현재 project 상태를 기반으로 업데이트 (설정 파일 기본값 사용)
          updatedProject = {
            ...project,
            name: finalProjectName,
            totalSupply: configTotalSupply || project.totalSupply,
            items: configTotalSupply || project.items,
            contractAddress: projectId,
            blockchain,
            links: {
              ...project.links,
              scope: blockchain === 'kaia' ? `https://kaiascan.io/address/${projectId}`
                : blockchain === 'zora' ? `https://explore.zora.energy/address/${projectId}`
                : blockchain === 'terra' ? `https://finder.terra.money/mainnet/address/${projectId}`
                  : `https://etherscan.io/address/${projectId}`,
            },
          };
          // 프로젝트 상태 업데이트 (설정 파일 기본값으로 즉시 표시)
          setProject(updatedProject);
          
          // Supabase에서 NFT만 먼저 가져오기 (RPC 호출 없음)
          try {
            // Try Supabase first
            const supaResult = await fetchNFTsFromSupabase(projectId, 0, ITEMS_PER_PAGE);
            if (supaResult.nfts.length > 0) {
              // Supabase NFT 이미지도 IPFS CDN 처리
              // 중복 제거: 같은 token_id가 여러 개 있으면 첫 번째 것만 사용
              const uniqueNFTs = new Map<string, typeof supaResult.nfts[0]>();
              supaResult.nfts.forEach((row) => {
                const tokenId = String(row.token_id);
                if (!uniqueNFTs.has(tokenId)) {
                  uniqueNFTs.set(tokenId, row);
                }
              });
              
              // 이미지 변환을 병렬로 처리하되, 초기 렌더링은 즉시 수행
              const nftItems = Array.from(uniqueNFTs.values()).map((row) => {
                const item = supabaseRowToNFT(row);
                // IPFS URL을 즉시 HTTP gateway URL로 변환 (간단한 변환만)
                if (item.image && item.image !== DEFAULT_FALLBACK) {
                  if (item.image.startsWith('ipfs://')) {
                    // 간단한 변환: ipfs:// -> gateway URL (빠른 fallback)
                    const hash = item.image.replace('ipfs://', '').split('/')[0];
                    item.image = `https://gateway.pinata.cloud/ipfs/${hash}`;
                  } else if (item.image.includes('/ipfs/')) {
                    // 이미 gateway URL 형식이면 그대로 사용
                    // 필요시 다른 gateway로 변환 가능
                  }
                }
                return item;
              });
              
              // 이미지 검증 호출 제거 (너무 많은 호출 발생)
              // NFTImage 컴포넌트에서 자동으로 처리하므로 여기서는 호출하지 않음
              // 중복 제거 후 실제 고유 NFT 개수 사용
              const supabaseTotal = nftItems.length;
              setProject(prev => ({
                ...prev,
                totalSupply:
                  prev.totalSupply && prev.totalSupply > 0
                    ? prev.totalSupply
                    : supabaseTotal,
                items: supabaseTotal > 0 ? supabaseTotal : (prev.items || 0),
              }));
              setAllNFTs(nftItems);
              setDisplayedNFTs(nftItems);
              // hasMore 설정: 총 개수가 현재 로드된 개수보다 많으면 true
              const totalFromSupabase = supaResult.total || 0;
              // total이 있으면 비교, 없으면 hasMore 플래그 사용
              const hasMoreItems = totalFromSupabase > 0 
                ? nftItems.length < totalFromSupabase
                : (supaResult.hasMore || nftItems.length >= ITEMS_PER_PAGE); // 한 페이지 분량을 가져왔으면 더 있을 수 있음
              setHasMore(hasMoreItems);
              setDataSource('supabase');
              setLoadMessage(`Source: Supabase mirror NFTS: ${nftItems.length}${totalFromSupabase > nftItems.length ? ` / ${totalFromSupabase}` : ''}`);
              // 초기 로드 후 prevFilterSortRef 업데이트
              prevFilterSortRef.current = {
                filteredLength: nftItems.length,
                sortBy: 'none',
                allNFTsLength: nftItems.length,
                displayedCount: nftItems.length,
              };
              clearTimeout(loadingTimeout);
              setLoading(false);
              return;
            }
            // Supabase에 데이터가 없으면 빈 상태로 표시하되, 최소한 프로젝트 정보는 표시
            // collectionsConfig에서 프로젝트 정보 가져오기
            const configItem = collectionsConfig.find((c) => c.id.toLowerCase() === projectId.toLowerCase());
            if (configItem) {
              setProject(prev => ({
                ...prev,
                name: configItem.name || prev.name,
                totalSupply: configItem.totalSupply || prev.totalSupply,
                items: configItem.totalSupply || prev.items,
              }));
            }
            
            setLoadMessage('Supabase에 미러링된 NFT가 없습니다. 백그라운드에서 동기화 중...');
            clearTimeout(loadingTimeout);
            setAllNFTs([]);
            setDisplayedNFTs([]);
            setHasMore(false);
            setDataSource(null);
            prevFilterSortRef.current = {
              filteredLength: 0,
              sortBy: 'none',
              allNFTsLength: 0,
              displayedCount: 0,
            };
            setLoading(false);
            
            // 백그라운드 RPC 동기화 완전 비활성화 (너무 많은 호출 발생)
            // Supabase에 데이터가 없으면 그냥 빈 상태로 표시
            // RPC 호출은 서버 사이드 스크립트에서만 수행
          } catch (e) {
            clearTimeout(loadingTimeout);
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.error('Supabase load error', e);
            }
            setLoadMessage('Supabase에서 데이터를 불러오지 못했습니다.');
            setAllNFTs([]);
            setDisplayedNFTs([]);
            setHasMore(false);
            setDataSource(null);
            prevFilterSortRef.current = {
              filteredLength: 0,
              sortBy: 'none',
              allNFTsLength: 0,
              displayedCount: 0,
            };
            setLoading(false);
          }
        } catch (e) {
          clearTimeout(loadingTimeout);
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.error('Contract data fetch error', e);
          }
          // 에러가 발생해도 프로젝트 이름은 유지 (이미 설정 파일에서 가져온 이름)
          // 프로젝트 이름이 비어있으면 설정 파일에서 다시 가져오기
          setProject(prev => {
            if (!prev.name || prev.name === 'Unknown Collection' || prev.name === projectId || prev.name.length < 3) {
              const fallbackName = getInitialProjectName();
              return { ...prev, name: fallbackName };
            }
            return prev;
          });
          setLoadMessage('컨트랙트 데이터를 불러오지 못했습니다.');
          setAllNFTs([]);
          setDisplayedNFTs([]);
          setHasMore(false);
          setDataSource(null);
          prevFilterSortRef.current = {
            filteredLength: 0,
            sortBy: 'none',
            allNFTsLength: 0,
            displayedCount: 0,
          };
          setLoading(false);
        }
      } else {
        // Non‑contract projects – 데이터 없음
        setAllNFTs([]);
        setDisplayedNFTs([]);
        setHasMore(false);
        setDataSource(null);
        setLoadMessage('컨트랙트 주소가 아닙니다.');
        prevFilterSortRef.current = {
          filteredLength: 0,
          sortBy: 'none',
          allNFTsLength: 0,
          displayedCount: 0,
        };
      }
      clearTimeout(loadingTimeout);
      setLoading(false);
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]); // project는 loadData 내부에서 클로저로 참조되므로 의존성에 포함하지 않음

  // Track previous filter/sort state and displayed count to detect changes
  const prevFilterSortRef = useRef<{ filteredLength: number; sortBy: typeof sortBy; allNFTsLength: number; displayedCount: number }>({
    filteredLength: 0,
    sortBy: 'none',
    allNFTsLength: 0,
    displayedCount: 0,
  });

  // Update displayed NFTs when filtering, sorting, or allNFTs changes
  useEffect(() => {
    let toDisplay = filteredNFTs;
    
    // Apply sorting
    if (sortBy !== 'none') {
      toDisplay = [...toDisplay].sort((a, b) => {
        if (sortBy === 'price') {
          if (a.price !== undefined && b.price !== undefined) {
            if (a.price !== b.price) return a.price - b.price;
            if (a.lastSale !== undefined && b.lastSale !== undefined) return a.lastSale - b.lastSale;
            if (a.lastSale !== undefined) return -1;
            if (b.lastSale !== undefined) return 1;
            return 0;
          }
          if (a.price !== undefined) return -1;
          if (b.price !== undefined) return 1;
          if (a.lastSale !== undefined && b.lastSale !== undefined) return a.lastSale - b.lastSale;
          if (a.lastSale !== undefined) return -1;
          if (b.lastSale !== undefined) return 1;
          return 0;
        } else if (sortBy === 'lastSale') {
          if (a.lastSale !== undefined && b.lastSale !== undefined) return a.lastSale - b.lastSale;
          if (a.lastSale !== undefined) return -1;
          if (b.lastSale !== undefined) return 1;
          return 0;
        } else if (sortBy === 'tokenId') {
          const aId = parseInt(a.tokenId, 10);
          const bId = parseInt(b.tokenId, 10);
          if (!isNaN(aId) && !isNaN(bId)) return aId - bId;
          return a.tokenId.localeCompare(b.tokenId);
        }
        return 0;
      });
    }
    
    // 필터링/정렬이 변경되었는지 확인
    const filterSortChanged = 
      prevFilterSortRef.current.filteredLength !== filteredNFTs.length ||
      prevFilterSortRef.current.sortBy !== sortBy;
    
    // allNFTs가 추가된 경우 (필터/정렬 변경이 아닌 경우)
    const allNFTsAdded = 
      !filterSortChanged && 
      prevFilterSortRef.current.allNFTsLength < allNFTs.length;
    
    // 필터링/정렬이 변경된 경우 초기화, allNFTs가 추가된 경우 현재 개수 유지하면서 증가
    let nextCount: number;
    if (filterSortChanged) {
      // 필터/정렬 변경 시 초기화
      nextCount = ITEMS_PER_PAGE;
    } else if (allNFTsAdded) {
      // allNFTs가 추가된 경우 현재 displayedNFTs 개수 유지 (스크롤 로딩으로 추가된 항목 포함)
      // displayedNFTs.length를 사용하여 현재 표시된 개수를 유지
      const currentDisplayedCount = displayedNFTs.length > 0 ? displayedNFTs.length : ITEMS_PER_PAGE;
      nextCount = currentDisplayedCount;
    } else {
      // 변경 사항이 없는 경우 현재 개수 유지
      const currentDisplayedCount = prevFilterSortRef.current.displayedCount || ITEMS_PER_PAGE;
      nextCount = currentDisplayedCount;
    }
    
    const newDisplayed = toDisplay.slice(0, nextCount);
    setDisplayedNFTs(newDisplayed);
    setHasMore(nextCount < toDisplay.length);
    
    // 이전 상태 업데이트
    prevFilterSortRef.current = {
      filteredLength: filteredNFTs.length,
      sortBy,
      allNFTsLength: allNFTs.length,
      displayedCount: newDisplayed.length,
    };
  }, [filteredNFTs, sortBy, allNFTs.length]);

  // Load more NFTs (pagination)
  const loadMoreNFTs = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      if (projectId.startsWith('0x') && projectId.length === 42) {
        if (dataSource === 'supabase') {
          // Supabase에서 더 불러오기
          const currentCount = allNFTs.length;
          const supaResult = await fetchNFTsFromSupabase(projectId, currentCount, ITEMS_PER_PAGE);
          
          if (supaResult.nfts.length > 0) {
            // 중복 제거
            const existingTokenIds = new Set(allNFTs.map(nft => nft.tokenId));
            const uniqueNewNFTs = supaResult.nfts.filter(row => !existingTokenIds.has(String(row.token_id)));
            
            // Supabase NFT 이미지도 IPFS CDN 처리 - 빠른 변환
            const newItems = uniqueNewNFTs.map((row) => {
              const item = supabaseRowToNFT(row);
              // IPFS URL을 즉시 HTTP gateway URL로 변환 (간단한 변환만)
              if (item.image && item.image !== DEFAULT_FALLBACK) {
                if (item.image.startsWith('ipfs://')) {
                  const hash = item.image.replace('ipfs://', '').split('/')[0];
                  item.image = `https://gateway.pinata.cloud/ipfs/${hash}`;
                }
              }
              return item;
            });
            
            // 이미지 검증 호출 제거 (너무 많은 호출 발생)
            // NFTImage 컴포넌트에서 자동으로 처리하므로 여기서는 호출하지 않음
            
            setAllNFTs(prev => [...prev, ...newItems]);
            // hasMore 업데이트: 총 개수와 현재 로드된 개수 비교
            const totalFromSupabase = supaResult.total || 0;
            const newTotalCount = allNFTs.length + newItems.length;
            setHasMore(totalFromSupabase > newTotalCount || supaResult.hasMore);
            
            if (import.meta.env.DEV) {
              // eslint-disable-next-line no-console
              console.log('[ProjectPage] Loaded more NFTs:', {
                newItems: newItems.length,
                total: newTotalCount,
                totalFromSupabase,
                hasMore: totalFromSupabase > newTotalCount || supaResult.hasMore,
              });
            }
          } else {
            setHasMore(false);
          }
        } else if (dataSource === 'contract') {
          // contract 데이터 소스는 더 이상 사용하지 않음 - Supabase만 사용
          // Supabase에서 더 불러오기
          const currentCount = allNFTs.length;
          const supaResult = await fetchNFTsFromSupabase(projectId, currentCount, ITEMS_PER_PAGE);
          
          if (supaResult.nfts.length > 0) {
            const existingTokenIds = new Set(allNFTs.map(nft => nft.tokenId));
            const uniqueNewNFTs = supaResult.nfts.filter(row => !existingTokenIds.has(String(row.token_id)));
            
            const newItems = uniqueNewNFTs.map((row) => {
              const item = supabaseRowToNFT(row);
              if (item.image && item.image !== DEFAULT_FALLBACK) {
                if (item.image.startsWith('ipfs://')) {
                  const hash = item.image.replace('ipfs://', '').split('/')[0];
                  item.image = `https://gateway.pinata.cloud/ipfs/${hash}`;
                }
              }
              return item;
            });
            
            setAllNFTs(prev => [...prev, ...newItems]);
            const totalFromSupabase = supaResult.total || 0;
            const newTotalCount = allNFTs.length + newItems.length;
            setHasMore(totalFromSupabase > newTotalCount || supaResult.hasMore);
            setDataSource('supabase'); // contract에서 supabase로 변경
          } else {
            setHasMore(false);
          }
        } else {
          // dataSource가 없으면 더 이상 불러올 데이터가 없음
          setHasMore(false);
        }
      } else {
        // 더 이상 불러올 데이터가 없음
        setHasMore(false);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.error('Error loading more NFTs:', error);
      }
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }, [projectId, allNFTs, project, loadingMore, hasMore, dataSource]);

  // Infinite scroll handler - improved with throttling
  useEffect(() => {
    let ticking = false;
    
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollHeight = document.documentElement.scrollHeight;
          const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
          const clientHeight = document.documentElement.clientHeight;
          
          // 스크롤이 하단 400px 이내에 도달하면 더 불러오기
          if (scrollHeight - scrollTop - clientHeight < 400 && hasMore && !loadingMore) {
            loadMoreNFTs();
          }
          
          ticking = false;
        });
        ticking = true;
      }
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loadMoreNFTs, hasMore, loadingMore]);

  const toggleTrait = (category: string, value: string) => {
    setSelectedTraits(prev => {
      const newTraits = { ...prev };
      if (!newTraits[category]) newTraits[category] = new Set();
      if (newTraits[category].has(value)) newTraits[category].delete(value);
      else newTraits[category].add(value);
      return newTraits;
    });
  };

  const toggleNFTSelection = (tokenId: string) => {
    setSelectedNFTs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(tokenId)) newSet.delete(tokenId);
      else newSet.add(tokenId);
      return newSet;
    });
  };

  const totalSelectedValue = Array.from(selectedNFTs).reduce((sum, tokenId) => {
    const nft = displayedNFTs.find(n => n.tokenId === tokenId);
    return sum + (nft?.price || 0);
  }, 0);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Back Navigation */}
      {onBack && (
        <div className="bg-[#0f0f0f] border-b border-[#1a1a1a]">
          <div className="container mx-auto px-3 md:px-4 py-3">
        <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-400 hover:text-[#00ff88] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
              <span className="text-xs md:text-sm">Back to Collections</span>
        </button>
          </div>
        </div>
      )}
        {/* Project Header */}
      <div className="bg-[#0a0a0a] border-b border-[#1a1a1a]">
        <div className="container mx-auto p-3 md:p-8">
          <div className="flex items-center gap-3 md:gap-6 mb-4 md:mb-6">
            <div className="w-16 h-16 md:w-24 md:h-24 rounded-lg overflow-hidden flex-shrink-0 bg-[#1a1a1a]">
              <NFTImage
                src={project.image}
                alt={project.name}
              className="w-full h-full object-cover"
            />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 md:gap-3 mb-1 md:mb-2">
                <h1 className="text-xl md:text-4xl truncate" style={{ fontFamily: 'serif' }}>
                  {displayProjectName}
                </h1>
                {project.blockchain && <BlockchainIcon blockchain={project.blockchain} size={20} className="opacity-80 md:w-6 md:h-6" />}
                <button className="text-gray-400 hover:text-[#00ff88] transition-colors flex-shrink-0"><Star className="w-4 h-4 md:w-6 md:h-6" /></button>
              </div>
              {(projectCreator && projectCreator !== 'Unknown' && projectCreator !== 'HODL.wiki Community') || projectDescription ? (
                <p className="text-xs md:text-sm text-gray-400 hidden md:block">
                  {projectCreator && projectCreator !== 'Unknown' && projectCreator !== 'HODL.wiki Community' 
                    ? `By ${projectCreator}` 
                    : projectDescription || ''}
                </p>
              ) : null}
            </div>
          </div>
          {/* Stats Row */}
          <div className="grid grid-cols-2 md:flex md:items-center gap-3 md:gap-8 mb-4 md:mb-6">
              {(() => {
              // collectionsConfig > project.items > project.totalSupply 우선순위
              const configItem = collectionsConfig.find((c) => c.id.toLowerCase() === projectId.toLowerCase());
              const configTotalSupply = configItem?.totalSupply;
              const baseTotal = configTotalSupply || 
                (typeof (project as any).items === 'number' && (project as any).items > 0
                  ? (project as any).items
                  : project.totalSupply) || 0;
              const effectiveTotal = baseTotal;
                const listedPercent =
                  effectiveTotal && effectiveTotal > 0 && project.listedCount > 0
                    ? ((project.listedCount / effectiveTotal) * 100).toFixed(1)
                    : '-';
                // 온체인 데이터가 있는지 확인 (totalSupply > 0 또는 owners > 0)
                const hasOnChainData = project.totalSupply > 0 || project.owners > 0;
                return (
                  <>
                    <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Floor Price
                      </div>
                      <div className="text-sm md:text-xl">
                        {hasOnChainData && project.floorPrice > 0 ? `${project.floorPrice.toFixed(2)} ETH` : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Items
                      </div>
                      <div className="text-sm md:text-xl">
                        {effectiveTotal > 0
                          ? effectiveTotal.toLocaleString()
                          : effectiveTotal === 0
                            ? '0'
                            : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Total Volume
                      </div>
                      <div className="text-sm md:text-xl">
                        {hasOnChainData && project.volume24h > 0 ? `${project.volume24h.toFixed(2)} ETH` : '-'}
                      </div>
          </div>
          <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Listed
                </div>
                      <div className="text-sm md:text-xl">
                        {hasOnChainData && listedPercent !== '-' ? `${listedPercent}%` : '-'}
              </div>
                </div>
                  <div>
                    <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                      Creator
                    </div>
                    <div className="text-xs md:text-sm text-gray-200 break-all">
                      {(() => {
                        const rawCreator = projectCreator || project.contractAddress;
                        if (!rawCreator) return '-';

                        const isAddress = rawCreator.startsWith('0x') && rawCreator.length === 42;
                        const short = isAddress
                          ? `${rawCreator.slice(0, 6)}...${rawCreator.slice(-4)}`
                          : rawCreator;

                        if (isAddress && project.links.scope) {
                          return (
                            <a
                              href={project.links.scope}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-[#00ff88] transition-colors"
                            >
                              {short}
                            </a>
                          );
                        }
                        return short;
                      })()}
                    </div>
                  </div>
                  </>
                );
              })()}
              </div>
            {/* Data source / load message / counts */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {dataSource && (
                <span className="inline-flex items-center rounded-full border border-[#2a2a2a] px-2 py-1 text-[10px] md:text-xs text-gray-400">
                  Source:&nbsp;
                  <span className="text-gray-200">
                    {dataSource === 'supabase' && 'Supabase mirror'}
                    {dataSource === 'contract' && 'On-chain metadata'}
                  </span>
                </span>
              )}
              {allNFTs.length > 0 && (
                <span className="inline-flex items-center rounded-full border border-[#2a2a2a] px-2 py-1 text-[10px] md:text-xs text-gray-400">
                  NFTs:&nbsp;
                  <span className="text-gray-200">
                    {allNFTs.length.toLocaleString()}
                  </span>
                </span>
              )}
              {loadMessage && (
                <span className="text-[10px] md:text-xs text-yellow-400">
                  {loadMessage}
                </span>
              )}
                </div>
            {/* Links Section */}
            {project.links && (
              <div className="flex flex-wrap items-center gap-2 md:gap-3">
                {project.links.website && (
                  <div className="relative group"><a href={project.links.website} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors" aria-label="Website"><Globe className="w-5 h-5" /></a></div>
                )}
                {project.links.twitter && (
                  <div className="relative group"><a href={project.links.twitter} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors" aria-label="X (Twitter)"><svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg></a></div>
                )}
                {project.links.discord && (
                  <div className="relative group"><a href={project.links.discord} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors" aria-label="Discord"><svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 0-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" /></svg></a></div>
                )}
                {project.links.scope && (
                  <div className="relative group"><a href={project.links.scope} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors" aria-label="Scope"><ExternalLink className="w-5 h-5" /></a></div>
                )}
                <div className="relative group"><button onClick={() => { const url = window.location.href; if (navigator.share) navigator.share({ title: project.name, url }); else navigator.clipboard.writeText(url); }} className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors" aria-label="Share"><Share2 className="w-5 h-5" /></button></div>
              </div>
            )}
              </div>
            </div>

      {/* Main Content */}
      <div className="container mx-auto px-3 md:px-4 py-4 md:py-6">
        <div className="flex gap-4 md:gap-6">
          {/* Left Sidebar (Filters) */}
          <div className="hidden lg:block w-72 flex-shrink-0">
            <div className="sticky top-24">
              <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
                <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
                  {/* Price Filter Section - Hidden for now */}
                  {/* 
                  <div className="border-b border-[#1a1a1a]">
                    <button
                      onClick={() => setExpandedFilterSections(prev => {
                        const s = new Set(prev);
                        if (s.has('price')) s.delete('price');
                        else s.add('price');
                        return s;
                      })}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#1a1a1a] transition-colors"
                    >
                      <span className="text-sm font-medium">Price</span>
                      {expandedFilterSections.has('price') ? (
                        <ChevronUp className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                    {expandedFilterSections.has('price') && (
                      <div className="px-4 pb-4">
                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder="Min"
                            value={priceRange.min || ''}
                            onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value ? parseFloat(e.target.value) : undefined }))}
                            className="flex-1 px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-xs focus:outline-none focus:border-[#00ff88] min-w-0"
                            disabled={!dataSource}
                          />
                          <input
                            type="number"
                            placeholder="Max"
                            value={priceRange.max || ''}
                            onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value ? parseFloat(e.target.value) : undefined }))}
                            className="flex-1 px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-xs focus:outline-none focus:border-[#00ff88] min-w-0"
                            disabled={!dataSource}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  */}

                  {/* Traits Section */}
                  <div className="border-b border-[#1a1a1a]">
                    <button
                      onClick={() => setExpandedFilterSections(prev => {
                        const s = new Set(prev);
                        if (s.has('traits')) s.delete('traits');
                        else s.add('traits');
                        return s;
                      })}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#1a1a1a] transition-colors"
                    >
                      <span className="text-sm font-medium">Traits</span>
                      {expandedFilterSections.has('traits') ? (
                        <ChevronUp className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                    {expandedFilterSections.has('traits') && (
                      <div className="px-4 pb-4 space-y-4">
                        {traitCategories.map(category => {
                          const isExpanded = expandedTraits.has(category);
                          const valuesMap = traitValuesByCategory[category];
                          const searchQuery = traitSearchQueries[category] || '';
                          let values = valuesMap ? Array.from(valuesMap.entries()).sort((a, b) => b[1] - a[1]) : [];
                          
                          // Filter values by search query
                          if (searchQuery) {
                            values = values.filter(([value]) => 
                              value.toLowerCase().includes(searchQuery.toLowerCase())
                            );
                          }
                          
                          return (
                            <div key={category} className="border-b border-[#1a1a1a] last:border-b-0 pb-3 last:pb-0">
                              <button
                                onClick={() => setExpandedTraits(prev => {
                                  const s = new Set(prev);
                                  if (s.has(category)) s.delete(category);
                                  else s.add(category);
                                  return s;
                                })}
                                className="w-full flex items-center justify-between py-2 hover:text-[#00ff88] transition-colors"
                              >
                                <span className="text-sm font-medium">{category}</span>
                                <span className="text-xs text-gray-500 ml-2">
                                  {valuesMap ? valuesMap.size : 0}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4 ml-2" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 ml-2" />
                                )}
                              </button>
                              {isExpanded && values.length > 0 && (
                                <div className="mt-2 space-y-2">
                                  {/* Search input for this trait category */}
                                  <div className="relative">
                                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-gray-500" />
                                    <input
                                      type="text"
                                      placeholder="Search by trait"
                                      value={searchQuery}
                                      onChange={(e) => setTraitSearchQueries(prev => ({ ...prev, [category]: e.target.value }))}
                                      className="w-full pl-7 pr-2 py-1.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-xs focus:outline-none focus:border-[#00ff88]"
                                    />
                                  </div>
                                  {/* Trait values list */}
                                  <div className="max-h-48 overflow-y-auto space-y-1.5">
                                    {values.map(([value, count]) => (
                                      <label key={value} className="flex items-center gap-2 text-sm cursor-pointer hover:text-gray-200 transition-colors py-1">
                                        <input
                                          type="checkbox"
                                          checked={selectedTraits[category]?.has(value) || false}
                                          onChange={() => toggleTrait(category, value)}
                                          className="w-4 h-4 rounded border-[#2a2a2a] bg-[#1a1a1a] text-[#00ff88] focus:ring-[#00ff88] focus:ring-offset-0 focus:ring-1"
                                        />
                                        <span className="flex-1 text-gray-400">{value}</span>
                                        <span className="text-xs text-gray-600">{count}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {traitCategories.length === 0 && (
                          <div className="text-xs text-gray-500 py-4 text-center">No traits available</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Main Grid Area */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
              <div className="text-xs md:text-sm text-gray-400">
                {displayedNFTs.length} / {filteredNFTs.length} items {filteredNFTs.length !== allNFTs.length && `(filtered from ${allNFTs.length})`}
              </div>
              <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full md:w-auto">
                {/* Sort Dropdown */}
                <div className="relative group">
                  <button
                    onClick={() => {
                      const opts: Array<'none' | 'price' | 'lastSale' | 'tokenId'> = ['none', 'price', 'lastSale', 'tokenId'];
                      const idx = opts.indexOf(sortBy);
                      setSortBy(opts[(idx + 1) % opts.length]);
                    }}
                    className="flex items-center gap-2 px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] transition-colors text-xs md:text-sm"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {sortBy === 'none' && 'Sort'}
                      {sortBy === 'price' && 'Price'}
                      {sortBy === 'lastSale' && 'Last Sale'}
                      {sortBy === 'tokenId' && 'Token ID'}
                    </span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                  <div className="absolute right-0 top-full mt-2 w-40 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                    <button onClick={() => setSortBy('none')} className={`w-full text-left px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${sortBy === 'none' ? 'text-[#00ff88]' : ''}`}>No Sort</button>
                    <button onClick={() => setSortBy('price')} className={`w-full text-left px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${sortBy === 'price' ? 'text-[#00ff88]' : ''}`}>Listing Price</button>
                    <button onClick={() => setSortBy('lastSale')} className={`w-full text-left px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${sortBy === 'lastSale' ? 'text-[#00ff88]' : ''}`}>Last Sale</button>
                    <button onClick={() => setSortBy('tokenId')} className={`w-full text-left px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${sortBy === 'tokenId' ? 'text-[#00ff88]' : ''}`}>Token ID</button>
                  </div>
                </div>
                <button
                  onClick={() => setSweepMode(!sweepMode)}
                  className={`px-2 md:px-4 py-2 rounded-lg border transition-colors text-xs md:text-sm ${sweepMode ? 'bg-[#00ff88] text-black border-[#00ff88]' : 'bg-[#1a1a1a] border-[#2a2a2a] hover:border-[#00ff88]'}`}
                >
                  <ShoppingCart className="w-3 h-3 md:w-4 md:h-4 inline mr-1 md:mr-2" />
                  <span className="hidden sm:inline">Sweep Mode</span>
                  <span className="sm:hidden">Sweep</span>
                </button>
                <div className="flex gap-1 bg-[#1a1a1a] rounded-lg p-1 border border-[#2a2a2a]">
                  <button onClick={() => setViewMode('grid')} className={`p-2 rounded transition-colors ${viewMode === 'grid' ? 'bg-[#2a2a2a]' : 'hover:bg-[#2a2a2a]'}`}>
                    <Grid className="w-4 h-4" />
                  </button>
                  <button onClick={() => setViewMode('list')} className={`p-2 rounded transition-colors ${viewMode === 'list' ? 'bg-[#2a2a2a]' : 'hover:bg-[#2a2a2a]'}`}>
                    <List className="w-4 h-4" />
            </button>
          </div>
        </div>
            </div>
        {/* NFT Grid */}
            {loading && displayedNFTs.length === 0 ? (
              <div className="flex items-center justify-center py-16 text-gray-400">
                <div className="text-center">
                  <div className="text-lg mb-2">Loading NFTs...</div>
                  <div className="text-sm">Fetching collection data</div>
                </div>
              </div>
            ) : displayedNFTs.length === 0 ? (
              <div className="flex items-center justify-center py-16 text-gray-400">
                <div className="text-center">
                  <div className="text-lg mb-2">No NFTs found</div>
                  <div className="text-sm">Try adjusting your filters</div>
                </div>
        </div>
            ) : (
              <div className={viewMode === 'grid' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4' : 'space-y-2'}>
                {displayedNFTs.map(nft => (
                  <div
                    key={nft.tokenId}
                    className={`bg-[#0f0f0f] border rounded-lg overflow-hidden hover:border-[#00ff88] transition-colors cursor-pointer ${selectedNFTs.has(nft.tokenId) ? 'border-[#00ff88] ring-2 ring-[#00ff88] ring-opacity-20' : 'border-[#1a1a1a]'}`}
                    onClick={() => {
                      if (sweepMode) toggleNFTSelection(nft.tokenId);
                      else onNavigateToNFT(projectId, nft.tokenId, project.blockchain);
                    }}
                  >
                    <div className="aspect-square relative">
                      <NFTImage
                  src={nft.image}
                  alt={nft.name}
                  className="w-full h-full object-cover"
                />
                      {sweepMode && (
                        <div className={`absolute top-2 right-2 w-5 h-5 md:w-6 md:h-6 rounded border-2 flex items-center justify-center ${selectedNFTs.has(nft.tokenId) ? 'bg-[#00ff88] border-[#00ff88]' : 'bg-black/50 border-white/50'}`}>
                          <span className="text-black text-[10px] md:text-xs">✓</span>
                        </div>
                      )}
                    </div>
                    <div className="p-2 md:p-3">
                      <div className="text-xs md:text-sm mb-1 truncate">{nft.name}</div>
                      <div className="flex items-center justify-between">
                        {nft.price !== undefined ? (
                          <div className="text-xs md:text-sm text-[#00ff88]">{nft.price.toFixed(2)}</div>
                        ) : (
                          <div className="text-xs md:text-sm text-gray-500">Not listed</div>
                        )}
                        {nft.lastSale !== undefined && (
                          <div className="text-[10px] md:text-xs text-gray-500">Last Sale: {nft.lastSale.toFixed(2)}</div>
                        )}
              </div>
              </div>
            </div>
          ))}
                {loadingMore && (
                  <div className="col-span-full flex items-center justify-center py-8 text-gray-400">
                    Loading more NFTs...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sweep Mode Footer */}
      {sweepMode && selectedNFTs.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-[#0f0f0f] border-t border-[#1a1a1a] py-3 md:py-4 z-50">
          <div className="container mx-auto px-3 md:px-4 flex items-center justify-between">
            <div>
              <div className="text-xs md:text-sm text-gray-400">{selectedNFTs.size} items selected</div>
              <div className="text-lg md:text-xl text-[#00ff88]">{totalSelectedValue.toFixed(2)} Ξ</div>
            </div>
            <div className="flex gap-2 md:gap-3">
              <button
                onClick={() => setSelectedNFTs(new Set())}
                className="px-3 md:px-6 py-2 md:py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] transition-colors text-xs md:text-sm"
              >
                <span className="hidden sm:inline">Clear Selection</span>
                <span className="sm:hidden">Clear</span>
              </button>
              <button className="px-3 md:px-6 py-2 md:py-3 bg-[#00ff88] text-black rounded-lg hover:bg-[#00cc6a] transition-colors text-xs md:text-sm">
                <span className="hidden sm:inline">Buy Selected ({selectedNFTs.size})</span>
                <span className="sm:hidden">Buy ({selectedNFTs.size})</span>
              </button>
        </div>
      </div>
    </div>
      )}
    </div>
  );
}
