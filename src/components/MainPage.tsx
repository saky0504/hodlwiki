import { TrendingUp, TrendingDown, Activity, Star, BadgeCheck } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { BlockchainIcon } from './BlockchainIcon';
import { bannerSlidesConfig } from '../config/projectConfig';
import { loadProjectData } from '../utils/projectDataLoader';
import { useCollectionData } from '../hooks/useCollectionData';
import { NFTImage } from './common/NFTImage';

// Other collection images
import logoImage from '../../imports/logo.png';
import reaperDuckImage from '../../imports/reaper-duck.png';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';

interface Collection {
  id: string;
  name: string;
  image: string;
  floorPrice: number;
  volume24h: number;
  change24h: number;
  listedCount: number;
  totalSupply: number;
  dormantDays: number;
  blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora';
}

interface MainPageProps {
  onNavigateToProject: (projectId: string) => void;
  onNavigateToWiki: (projectId: string) => void;
  onNavigateToWikiMain?: () => void;
  onNavigateToCollections?: () => void;
  onNavigateToNFT?: (projectId: string, tokenId: string, blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora') => void;
}

// Collections는 공통 훅에서 가져옵니다 (CollectionListPage와 동일한 데이터 소스)

// Recent sales interface - 실제 데이터로 채워짐
interface RecentSale {
  id: string;
  collection: string;
  tokenId: string;
  image: string;
  price?: number;
  from?: string;
  to?: string;
  time: string;
  type: 'sale' | 'transfer' | 'mint';
}

// Mock wiki projects - forgotten projects
const wikiProjects = [
  {
    id: 'terra',
    name: 'Terra',
    image: 'https://images.unsplash.com/photo-1634979150381-b271f68da27d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjcnlwdG9jdXJyZW5jeSUyMGNyYXNofGVufDF8fHx8MTc2NDIyMjUxN3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: '$60B ecosystem collapsed in 72 hours',
    holders: 280000,
  },
  {
    id: 'ftx',
    name: 'FTX',
    image: 'https://images.unsplash.com/photo-1719464521902-4dc9595b182d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaW5hbmNpYWwlMjBleGNoYW5nZSUyMHRyYWRpbmd8ZW58MXx8fHwxNzY0MjIyNTE4fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'Used customer funds for personal investments',
    holders: 1000000,
  },
  {
    id: 'metakongz',
    name: 'Metakongz',
    image: 'https://images.unsplash.com/photo-1602023443712-d527fae4d743?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxORlQlMjBnb3JpbGxhJTIwYXJ0fGVufDF8fHx8MTc2NDIyMjUxOHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'Promised metaverse, delivered JPEGs',
    holders: 45000,
  },
  {
    id: 'klay',
    name: 'Klay',
    image: 'https://images.unsplash.com/photo-1639322537231-2f206e06af84?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxibG9ja2NoYWluJTIwbmV0d29ya3xlbnwxfHx8fDE3NjQyMTgyNTR8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'From $4 to $0.12 - A masterclass in gravity',
    holders: 156000,
  },
  {
    id: 'kwon-do',
    name: 'Kwon Do',
    image: 'https://images.unsplash.com/photo-1622570230304-a37c75da9d70?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjcnlwdG8lMjBjZW98ZW58MXx8fHwxNzY0MjIyNTE5fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'On the run, but tweets still bullish',
    holders: 320000,
  },
];

export function MainPage({ onNavigateToProject, onNavigateToWiki, onNavigateToWikiMain, onNavigateToCollections, onNavigateToNFT }: MainPageProps) {
  const [sortBy, setSortBy] = useState<'volume' | 'floor' | 'change'>('volume');
  const [currentSlide, setCurrentSlide] = useState(0);
  const totalSlides = 5;
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  
  // 공통 컬렉션 데이터 훅 사용 - CollectionListPage와 같은 데이터 소스 (캐시 공유)
  const { collections: allCollections } = useCollectionData();
  
  // 최근 업데이트된 NFT 목록 (Alive 섹션용)
  const [recentSales, setRecentSales] = useState<RecentSale[]>([]);
  
  // Banner slide project data state
  interface BannerProjectData {
    name?: string;
    creator?: string;
    image?: string; // 프로젝트 로고/이미지
    floorPrice?: number;
    items?: number;
    totalVolume?: number;
    listedPercent?: number;
  }
  
  const [bannerProjectData, setBannerProjectData] = useState<Record<number, BannerProjectData>>({});

  // Banner slides with project data - 설정 파일에서 가져오기
  // Admin이 src/config/projectConfig.ts에서 관리할 수 있습니다
  const bannerSlides = useMemo(() => bannerSlidesConfig, []);
  
  // Load banner slide project data from IPFS/contract
  useEffect(() => {
    const loadBannerData = async () => {
      const dataPromises = bannerSlides.map(async (slide, index) => {
        if (!slide.contractAddress || !slide.contractAddress.startsWith('0x') || slide.contractAddress.length !== 42) {
          return { index, data: null };
        }
        
        const lowerAddr = slide.contractAddress.toLowerCase();

        // 1) 우선 공통 컬렉션 데이터(useCollectionData)에서 매칭 시도
        const fromCollections = allCollections.find(
          (c) => c.id.toLowerCase() === lowerAddr,
        );

        if (fromCollections) {
          const fromColData: BannerProjectData = {
            name: fromCollections.name,
            image: fromCollections.image || undefined,
            floorPrice:
              fromCollections.floorPrice > 0 ? fromCollections.floorPrice : undefined,
            items:
              fromCollections.totalSupply > 0
                ? fromCollections.totalSupply
                : undefined,
            totalVolume:
              fromCollections.volume24h > 0
                ? fromCollections.volume24h
                : undefined,
            listedPercent:
              fromCollections.totalSupply > 0 && fromCollections.listedCount > 0
                ? (fromCollections.listedCount / fromCollections.totalSupply) * 100
                : undefined,
          };

          return { index, data: fromColData };
        }

        // 2) 없다면 설정 파일 기본값만 사용 (RPC 호출 최소화)
        // useCollectionData에서 이미 로드 중이므로 여기서는 기본값만 사용
        const { collectionsConfig } = await import('../config/projectConfig');
        const configItem = collectionsConfig.find(
          (c) => c.id.toLowerCase() === lowerAddr
        );
        
        return {
          index,
          data: {
            name: configItem?.name || slide.contractAddress.slice(0, 6) + '...' + slide.contractAddress.slice(-4),
          }
        };
      });
      
      const results = await Promise.all(dataPromises);
      const newData: Record<number, BannerProjectData> = {};
      results.forEach(({ index, data }) => {
        if (data) {
          newData[index] = data;
        }
      });
      setBannerProjectData(newData);
    };
    
    loadBannerData();
  }, [bannerSlides, allCollections]);

  // 최근 업데이트된 NFT 로드 (Alive 섹션용)
  useEffect(() => {
    const loadRecentNFTs = async () => {
      try {
        const { supabase } = await import('../utils/supabaseClient');
        const { data, error } = await supabase
          .from('nfts')
          .select('contract_address, token_id, name, image, updated_at')
          .order('updated_at', { ascending: false })
          .limit(6);

        if (error || !data || data.length === 0) {
          setRecentSales([]);
          return;
        }

        // 컬렉션 이름을 설정 파일에서 가져오기 (collections 테이블 조회 제거 - 404 에러 방지)
        const { collectionsConfig } = await import('../config/projectConfig');
        const collectionMap = new Map<string, string>();
        
        // 설정 파일에서 컬렉션 이름 매핑
        const uniqueAddresses = [...new Set(data.map(nft => nft.contract_address))];
        uniqueAddresses.forEach(address => {
          const configItem = collectionsConfig.find(c => c.id.toLowerCase() === address.toLowerCase());
          if (configItem?.name) {
            collectionMap.set(address, configItem.name);
          }
        });

        // 컬렉션 이름 매핑
        const sales: RecentSale[] = data.map((nft) => {
            const collectionName = collectionMap.get(nft.contract_address) || nft.contract_address.slice(0, 6) + '...' + nft.contract_address.slice(-4);
            
            // 시간 계산
            const updatedAt = nft.updated_at ? new Date(nft.updated_at) : new Date();
            const now = new Date();
            const diffMs = now.getTime() - updatedAt.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);
            
            let timeStr = '';
            if (diffMins < 60) {
              timeStr = `${diffMins}m ago`;
            } else if (diffHours < 24) {
              timeStr = `${diffHours}h ago`;
            } else {
              timeStr = `${diffDays}d ago`;
            }

            return {
              id: nft.contract_address,
              collection: collectionName,
              tokenId: `#${nft.token_id}`,
              image: nft.image || DEFAULT_FALLBACK,
              time: timeStr,
              type: 'transfer' as const,
            };
          });

        setRecentSales(sales);
      } catch (error) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error('Failed to load recent NFTs:', error);
        }
        setRecentSales([]);
      }
    };

    loadRecentNFTs();
  }, []);

  // Auto-advance carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev: number) => (prev + 1) % bannerSlides.length);
    }, 5000); // Change slide every 5 seconds

    return () => clearInterval(timer);
  }, [bannerSlides.length]);

  // 정렬된 컬렉션 (allCollections 기반)
  const sortedCollections = useMemo(() => {
    const sorted = [...allCollections].sort((a, b) => {
      if (sortBy === 'volume') return b.volume24h - a.volume24h;
      if (sortBy === 'floor') return b.floorPrice - a.floorPrice;
      return b.change24h - a.change24h;
    });
    return sorted;
  }, [allCollections, sortBy]);
  
  const handleSort = (field: 'volume' | 'floor' | 'change') => {
    setSortBy(field);
  };

  const toggleFavorite = (id: string) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(id)) {
      newFavorites.delete(id);
    } else {
      newFavorites.add(id);
    }
    setFavorites(newFavorites);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Hero Banner Section */}
      <div className="relative h-[300px] md:h-[460px] overflow-hidden bg-[#0f0f0f]">
        {/* Carousel Images */}
        <div className="absolute inset-0">
          {bannerSlides.map((slide, index) => {
            const projectData = bannerProjectData[index];
            const altText = projectData?.name || `Banner slide ${index + 1}`;
            const isClickable = slide.contractAddress && slide.contractAddress.startsWith('0x') && slide.contractAddress.length === 42;
            const isActive = index === currentSlide;
            
            return (
              <div
                key={index}
                className={`absolute inset-0 transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'
                  } ${isClickable && isActive ? 'cursor-pointer' : ''}`}
                onClick={() => {
                  if (isClickable && isActive && slide.contractAddress) {
                    onNavigateToProject(slide.contractAddress);
                  }
                }}
              >
                <img
                  src={slide.image}
                  alt={altText}
                  className="w-full h-full object-cover pointer-events-none"
                  onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
                />
              </div>
            );
          })}
        </div>


        {/* Project Info Overlay - Bottom Left */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-8 pointer-events-none">
          <div className="container mx-auto">
            {bannerSlides.map((slide, index) => {
              const projectData = bannerProjectData[index];
              
              // 프로젝트 데이터가 있고 (name이 있거나 통계 정보가 있으면) 오버레이 표시
              const hasData = projectData && (
                projectData.name || 
                (projectData.floorPrice !== undefined && projectData.floorPrice > 0) || 
                (projectData.items !== undefined && projectData.items > 0) || 
                (projectData.totalVolume !== undefined && projectData.totalVolume > 0) || 
                (projectData.listedPercent !== undefined && projectData.listedPercent > 0)
              );
              
              const isActive = index === currentSlide;
              const isClickable = slide.contractAddress && slide.contractAddress.startsWith('0x') && slide.contractAddress.length === 42;
              
              // 데이터가 없으면 오버레이를 표시하지 않음
              if (!hasData) {
                return null;
              }
              
              return (
                <div
                  key={index}
                  className={`transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0 absolute'
                    } pointer-events-none`}
                >
                  <div className="max-w-xl">
                    {projectData.name && (
                      <>
                        <h2 className="text-2xl md:text-4xl mb-2 flex items-center gap-2" style={{ fontFamily: 'serif' }}>
                          {projectData.name}
                          <BadgeCheck className="w-4 h-4 md:w-6 md:h-6 text-[#00ff88]" />
                        </h2>
                        {projectData.creator && (
                          <p className="text-xs md:text-sm text-gray-400 mb-3 md:mb-4 flex items-center gap-1">
                            By {projectData.creator}
                            <BadgeCheck className="w-2 h-2 md:w-3 md:h-3 text-[#00ff88]" />
                          </p>
                        )}
                      </>
                    )}

                    {/* Stats Grid - 의미 있는 데이터가 있을 때만 표시 (0보다 큰 값) */}
                    {((projectData.floorPrice !== undefined && projectData.floorPrice > 0) || 
                      (projectData.items !== undefined && projectData.items > 0) || 
                      (projectData.totalVolume !== undefined && projectData.totalVolume > 0) || 
                      (projectData.listedPercent !== undefined && projectData.listedPercent > 0)) && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 bg-black/60 backdrop-blur-sm rounded-lg border border-[#1a1a1a] p-3 md:p-4">
                        {projectData.floorPrice !== undefined && projectData.floorPrice > 0 && (
                          <div>
                            <div className="text-gray-500 uppercase mb-1">Floor Price</div>
                            <div className="text-[#00ff88]">
                              {projectData.floorPrice < 0.01
                                ? `< ${projectData.floorPrice.toFixed(4)} POOP`
                                : `${projectData.floorPrice.toFixed(2)} POOP`
                              }
                            </div>
                          </div>
                        )}
                        {projectData.items !== undefined && projectData.items > 0 && (
                          <div>
                            <div className="text-gray-500 uppercase mb-1">Items</div>
                            <div>{projectData.items.toLocaleString()}</div>
                          </div>
                        )}
                        {projectData.totalVolume !== undefined && projectData.totalVolume > 0 && (
                          <div>
                            <div className="text-gray-500 uppercase mb-1">Total Volume</div>
                            <div>{projectData.totalVolume >= 1000 
                              ? `${(projectData.totalVolume / 1000).toFixed(0)}K POOP`
                              : `${projectData.totalVolume.toLocaleString()} POOP`
                            }</div>
                          </div>
                        )}
                        {projectData.listedPercent !== undefined && projectData.listedPercent > 0 && (
                          <div>
                            <div className="text-gray-500 uppercase mb-1">Listed</div>
                            <div>{projectData.listedPercent.toFixed(1)}%</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Carousel Indicators */}
      <div className="bg-[#0a0a0a] py-3">
        <div className="container mx-auto px-3 md:px-4">
          <div className="flex gap-2">
            {bannerSlides.map((slide, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className="h-2 flex-1 rounded-full transition-all hover:opacity-80"
                style={{
                  backgroundColor: index === currentSlide ? slide.color : '#2a2a2a'
                }}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 md:px-4 py-4 md:py-6">
        {/* Wiki Section */}
        <div className="mb-6">
          <div
            onClick={onNavigateToWikiMain}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <h2 className="text-2xl md:text-3xl" style={{ fontFamily: 'serif' }}>
              Wiki
            </h2>
            <p className="text-xs md:text-sm text-gray-500 mt-1">
              I remember the shit that is fading away.
            </p>
          </div>
        </div>

        {/* Mobile View - Card Layout */}
        <div className="md:hidden space-y-3">
          {wikiProjects.map((project, index) => (
            <button
              key={index}
              onClick={() => onNavigateToWiki(project.id)}
              className="w-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-4 hover:border-[#00ff88] transition-colors"
            >
              <div className="flex gap-3">
                <NFTImage
                  src={project.image}
                  alt={project.name}
                  className="w-16 h-16 rounded-lg object-cover border border-[#2a2a2a]"
                />
                <div className="flex-1 text-left">
                  <div className="hover:text-[#00ff88] transition-colors mb-1">
                    {project.name}
                  </div>
                  <div className="text-xs text-gray-500 line-clamp-2 mb-2">
                    {project.achievements}
                  </div>
                  <div className="text-xs text-gray-400">
                    {project.holders.toLocaleString()} victims
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Desktop View - Table Layout */}
        <div className="hidden md:block bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-[auto_auto_1fr_auto] gap-4 px-6 py-3 bg-[#1a1a1a] border-b border-[#2a2a2a] text-xs text-gray-500">
            <div className="w-20">Name</div>
            <div className="w-48"></div>
            <div>Achievements</div>
            <div className="w-32 text-right">Victims</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-[#1a1a1a]">
            {wikiProjects.map((project, index) => (
              <button
                key={index}
                onClick={() => onNavigateToWiki(project.id)}
                className="w-full grid grid-cols-[auto_auto_1fr_auto] gap-4 px-6 py-4 hover:bg-[#1a1a1a] transition-colors"
              >
                {/* Project Image */}
                <div className="w-20 flex items-center">
                  <NFTImage
                    src={project.image}
                    alt={project.name}
                    className="w-16 h-16 rounded-lg object-cover border border-[#2a2a2a]"
                  />
                </div>

                {/* Project Name */}
                <div className="w-48 flex items-center text-left">
                  <div className="hover:text-[#00ff88] transition-colors">
                    {project.name}
                  </div>
                </div>

                {/* Achievements */}
                <div className="flex items-center text-left">
                  <div className="text-sm text-gray-500">{project.achievements}</div>
                </div>

                {/* Victims */}
                <div className="w-32 flex items-center justify-end text-right">
                  <div className="text-sm text-gray-400">{project.holders.toLocaleString()}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Collection Section */}
        <div className="mt-8 md:mt-12">
          <div className="mb-6">
            <div
              onClick={onNavigateToCollections}
              className="cursor-pointer hover:opacity-80 transition-opacity"
            >
              <h1 className="text-2xl md:text-3xl" style={{ fontFamily: 'serif' }}>
                Collection
              </h1>
              <p className="text-xs md:text-sm text-gray-500 mt-1">
                There are very few places where you can see images of these guys anymore.
              </p>
            </div>
          </div>

          {/* Mobile View - Card Layout */}
          <div className="md:hidden space-y-3 mb-6">
            {sortedCollections.slice(0, 6).map((collection, index) => (
              <button
                key={collection.id}
                onClick={() => onNavigateToProject(collection.id)}
                className="w-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-4 hover:border-[#00ff88] transition-colors"
              >
                <div className="flex gap-3">
                  <NFTImage
                    src={collection.image}
                    alt={collection.name}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="hover:text-[#00ff88] transition-colors">
                        {collection.name}
                      </div>
                      <BadgeCheck className="w-3 h-3 text-[#00ff88]" />
                      {collection.blockchain && (
                        <BlockchainIcon blockchain={collection.blockchain} size={14} className="opacity-80" />
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mb-2">
                      {collection.totalSupply > 0 ? `${collection.totalSupply.toLocaleString()} items` : '-'}
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                      <span className="text-gray-500">Floor: </span>
                      <span className="text-[#00ff88]">
                        {collection.floorPrice > 0 ? `${collection.floorPrice.toFixed(2)} Ξ` : '-'}
                      </span>
                      </div>
                      <div className={collection.change24h > 0 ? 'text-green-500' : 'text-red-500'}>
                        {collection.change24h > 0 ? '+' : ''}{collection.change24h.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop View - Leaderboard Table */}
          <div className="hidden md:block bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden mb-6">
            {/* Table Header */}
            <div className="grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] gap-4 px-6 py-3 bg-[#1a1a1a] border-b border-[#2a2a2a] text-xs text-gray-500">
              <div className="w-8"></div>
              <div>Collection</div>
              <div
                className="cursor-pointer hover:text-[#00ff88] transition-colors w-32"
                onClick={() => handleSort('floor')}
              >
                Floor Price {sortBy === 'floor' && '↓'}
              </div>
              <div
                className="cursor-pointer hover:text-[#00ff88] transition-colors w-32"
                onClick={() => handleSort('volume')}
              >
                Volume {sortBy === 'volume' && '↓'}
              </div>
              <div
                className="cursor-pointer hover:text-[#00ff88] transition-colors w-32"
                onClick={() => handleSort('change')}
              >
                24h Change {sortBy === 'change' && '↓'}
              </div>
              <div className="w-28">Last Activity</div>
              <div className="text-right w-20">Listed</div>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-[#1a1a1a]">
              {sortedCollections.map((collection, index) => (
                <div
                  key={collection.id}
                  className="grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] gap-4 px-6 py-4 hover:bg-[#1a1a1a] transition-colors"
                >
                  <div className="w-8 flex items-center">
                    <button
                      className={`transition-colors ${favorites.has(collection.id)
                          ? 'text-[#00ff88]'
                          : 'text-gray-500 hover:text-[#00ff88]'
                        }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(collection.id);
                      }}
                    >
                      <Star
                        className={`w-5 h-5 ${favorites.has(collection.id) ? 'fill-[#00ff88]' : ''}`}
                      />
                    </button>
                  </div>

                  <button
                    onClick={() => onNavigateToProject(collection.id)}
                    className="flex items-center gap-3 text-left"
                  >
                    <NFTImage
                      src={collection.image}
                      alt={collection.name}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                    <div>
                      <div className="hover:text-[#00ff88] transition-colors flex items-center gap-1.5">
                        {collection.name}
                        <BadgeCheck className="w-4 h-4 text-[#00ff88]" />
                        {collection.blockchain && (
                          <BlockchainIcon blockchain={collection.blockchain} size={16} className="opacity-80" />
                        )}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {collection.totalSupply.toLocaleString()} items
                      </div>
                    </div>
                  </button>

                  <div className="w-32 flex items-center">
                    <div>
                      <div className="text-[#00ff88]">
                        {collection.floorPrice > 0 ? `${collection.floorPrice.toFixed(2)} Ξ` : '-'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {collection.floorPrice > 0 ? `$${(collection.floorPrice * 2000).toFixed(0)}` : '-'}
                      </div>
                    </div>
                  </div>

                  <div className="w-32 flex items-center">
                    <div>
                      <div>{collection.volume24h > 0 ? `${collection.volume24h.toFixed(1)} Ξ` : '-'}</div>
                      <div className="text-xs text-gray-500">
                        {collection.volume24h > 0 ? `$${(collection.volume24h * 2000).toFixed(0)}` : '-'}
                      </div>
                    </div>
                  </div>

                  <div className="w-32 flex items-center">
                    {collection.change24h !== 0 ? (
                      <div
                        className={`flex items-center gap-1 ${
                          collection.change24h > 0 ? 'text-green-500' : 'text-red-500'
                        }`}
                      >
                        {collection.change24h > 0 ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        <span>{Math.abs(collection.change24h).toFixed(1)}%</span>
                      </div>
                    ) : (
                      <div className="text-xs text-gray-500">-</div>
                    )}
                  </div>

                  <div className="w-28 flex items-center">
                    <div className="text-sm text-gray-400">
                      {collection.hasActivity24h ? (
                        <span className="text-[#00ff88]">Active</span>
                      ) : collection.dormantDays > 0 ? (
                        <span>{collection.dormantDays}d ago</span>
                      ) : (
                        <span>-</span>
                      )}
                    </div>
                  </div>

                  <div className="w-20 flex items-center justify-end text-gray-400 text-sm">
                    {collection.listedCount}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Alive Section */}
          <div className="mt-8 md:mt-12">
            <div className="mb-6">
              <h2 className="text-2xl md:text-3xl" style={{ fontFamily: 'serif' }}>
                Alive
              </h2>
              <p className="text-xs md:text-sm text-gray-500 mt-1">
                This bastard was alive!!
              </p>
            </div>

            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
              <div className="divide-y divide-[#1a1a1a]">
                {recentSales.map((sale, index) => (
                  <button
                    key={index}
                    onClick={() => onNavigateToNFT ? onNavigateToNFT(sale.id, sale.tokenId, undefined) : onNavigateToProject(sale.id)}
                    className="w-full px-3 md:px-6 py-3 md:py-4 hover:bg-[#1a1a1a] transition-colors"
                  >
                    <div className="flex items-center gap-3 md:gap-4">
                      {/* NFT Image */}
                      <NFTImage
                        src={sale.image}
                        alt={`${sale.collection} ${sale.tokenId}`}
                        className="w-12 h-12 md:w-16 md:h-16 rounded-lg object-cover border border-[#2a2a2a]"
                      />

                      {/* Info Section */}
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="hover:text-[#00ff88] transition-colors truncate text-sm md:text-base">
                            {sale.collection}
                          </span>
                          <span className="text-gray-500 text-xs md:text-sm whitespace-nowrap">{sale.tokenId}</span>
                        </div>
                        {sale.from && sale.to && (
                          <div className="hidden md:flex items-center gap-3 text-xs text-gray-500">
                            <span>From <span className="text-gray-400">{sale.from}</span></span>
                            <span>→</span>
                            <span>To <span className="text-gray-400">{sale.to}</span></span>
                          </div>
                        )}
                        <div className="md:hidden text-xs text-gray-500">
                          {sale.time}
                        </div>
                      </div>

                      {/* Price and Time */}
                      <div className="text-right">
                        {sale.price !== undefined ? (
                          <div className="text-[#00ff88] mb-1 text-sm md:text-base">
                            {sale.price} POOP
                          </div>
                        ) : (
                          <div className="text-gray-500 mb-1 text-xs md:text-sm">
                            Updated
                          </div>
                        )}
                        <div className="hidden md:block text-xs text-gray-500">
                          {sale.time}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}