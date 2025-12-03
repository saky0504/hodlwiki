import { Star, Grid, List, ShoppingCart, ChevronDown, Globe, ExternalLink, Share2, ArrowUpDown, ArrowLeft } from 'lucide-react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { fetchContractData, fetchNFTMetadata, fetchImageFromIPFSGateways, fetchCollectionStats, NFTMetadata } from '../utils/contractUtils';
import { SupabaseNFT } from '../utils/supabaseClient';
import { fetchNFTsFromSupabase } from '../utils/supabaseUtils';
import { BlockchainIcon } from './BlockchainIcon';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';
import { getIPFSImageUrl } from '../utils/ipfsCDN';
import { NFTImage } from './common/NFTImage';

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
  onNavigateToNFT: (projectId: string, tokenId: string) => void;
  onBack?: () => void;
}

// Default project template
const defaultProject = {
  name: 'Unknown Collection',
  banner: undefined,
  floorPrice: 0,
  volume24h: 0,
  change24h: 0,
  listedCount: 0,
  totalSupply: 0,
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
  return {
    tokenId: row.token_id,
    name: row.name,
    image: row.image || DEFAULT_FALLBACK,
    price: undefined,
    lastSale: undefined,
    traits,
  };
};

// 실제 NFT를 컨트랙트에서 가져오기 (IPFS 데이터 사용)
const fetchRealNFTsFromContract = async (projectId: string, totalSupplyHint?: number, project?: any, blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora'): Promise<NFTItem[]> => {
  const projectDataItem = project || defaultProject;
  const hint = typeof totalSupplyHint === 'number' && totalSupplyHint > 0
    ? totalSupplyHint
    : (typeof projectDataItem.totalSupply === 'number' && projectDataItem.totalSupply > 0
        ? projectDataItem.totalSupply
        : 20);
  // totalSupply만큼 모두 생성 (최대 10000개로 제한하여 성능 고려)
  const count = Math.min(Math.max(1, hint), 10000);
  
  // Try to fetch real NFT metadata for first few items
  const nfts: NFTItem[] = [];
  const MAX_REAL_FETCH = Math.min(10, count);
  const actualBlockchain = blockchain || projectDataItem.blockchain || 'ethereum';
  
  // Fetch real NFT data for first few items if contract address exists
  if (projectId.startsWith('0x') && projectId.length === 42) {
    for (let i = 0; i < MAX_REAL_FETCH; i++) {
      const tokenId = String(i + 1);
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
        // Continue with mock data if fetch fails
      }
      // Small delay to avoid rate limiting
      if (i < MAX_REAL_FETCH - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }
  
  // Fill remaining with mock data
  const remainingCount = count - nfts.length;
  for (let i = nfts.length; i < count; i++) {
    const tokenIdNum = i + 1;
    const isListed = Math.random() > 0.6;
    const hasLastSale = Math.random() > 0.3;
    nfts.push({
      tokenId: String(tokenIdNum),
      name: `${projectDataItem.name} #${tokenIdNum}`,
      image: DEFAULT_FALLBACK,
      price: isListed ? (projectDataItem.floorPrice || 0) + (Math.random() * 10 - 5) : undefined,
      lastSale: hasLastSale ? (projectDataItem.floorPrice || 0) + (Math.random() * 10 - 5) : undefined,
      traits: {
        Background: ['Gray', 'Blue', 'Green', 'Purple'][Math.floor(Math.random() * 4)],
        Fur: ['Brown', 'Black', 'Gold', 'Zombie'][Math.floor(Math.random() * 4)],
        Eyes: ['Hollow', 'Spectral', 'Dead', 'Glowing'][Math.floor(Math.random() * 4)],
        Mouth: ['Grin', 'Jaw', 'Fangs', 'Decay'][Math.floor(Math.random() * 4)],
      },
    });
  }
  
  return nfts;
};

// Fetch NFTs directly from contract (used as fallback)
async function fetchNFTsFromContract(
  contractAddress: string,
  project: any,
  startTokenId: number = 1,
  count: number = 40,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'
): Promise<NFTItem[]> {
  const nfts: NFTItem[] = [];
  const BATCH_SIZE = 5;
  const batches = Math.ceil(count / BATCH_SIZE);
  for (let b = 0; b < batches; b++) {
    const batchStart = b * BATCH_SIZE;
    const batchCount = Math.min(BATCH_SIZE, count - batchStart);
    const promises = Array.from({ length: batchCount }, (_, i) => {
      const tokenId = startTokenId + batchStart + i;
      return (async () => {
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
            let imageUrl = DEFAULT_FALLBACK;
            if (metadata.image && metadata.image.trim() !== '') {
              const workingImageUrl = await fetchImageFromIPFSGateways(metadata.image);
              if (workingImageUrl) {
                imageUrl = workingImageUrl;
              }
            }
            const isListed = Math.random() > 0.6;
            const hasLastSale = Math.random() > 0.3;
            return {
              tokenId: String(tokenId),
              name: metadata.name || `${project.name} #${tokenId}`,
              image: imageUrl,
              price: isListed ? project.floorPrice + (Math.random() * 10 - 5) : undefined,
              lastSale: hasLastSale ? project.floorPrice + (Math.random() * 10 - 5) : undefined,
              traits,
            } as NFTItem;
          }
        } catch (error) {
          return null;
        }
        return null;
      })();
    });
    const results = await Promise.all(promises);
    results.forEach(item => {
      if (item) nfts.push(item);
    });
    if (b < batches - 1) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }
  return nfts;
}

// Generate NFTs using contract fetch (initial batch)
async function generateNFTsForContract(contractAddress: string, project: any, totalSupply: number): Promise<NFTItem[]> {
  const blockchain = project.blockchain || 'ethereum';
  try {
    const firstBatch = await fetchNFTsFromContract(contractAddress, project, 1, 40, blockchain);
    if (firstBatch.length > 0) {
      return firstBatch;
    }
  } catch (error) {
    // ignore
  }
  const maxDisplay = totalSupply > 0 ? Math.min(1000, totalSupply) : 1000;
  const count = Math.min(Math.max(1, maxDisplay), 1000);
  return Array.from({ length: count }, (_, i) => {
    const tokenId = String(i + 1);
    const isListed = Math.random() > 0.6;
    const hasLastSale = Math.random() > 0.3;
    return {
      tokenId,
      name: `${project.name} #${tokenId}`,
      image: DEFAULT_FALLBACK,
      price: isListed ? project.floorPrice + (Math.random() * 10 - 5) : undefined,
      lastSale: hasLastSale ? project.floorPrice + (Math.random() * 10 - 5) : undefined,
      traits: {
        Background: ['Gray', 'Blue', 'Green', 'Purple'][Math.floor(Math.random() * 4)],
        Fur: ['Brown', 'Black', 'Gold', 'Zombie'][Math.floor(Math.random() * 4)],
        Eyes: ['Hollow', 'Spectral', 'Dead', 'Glowing'][Math.floor(Math.random() * 4)],
        Mouth: ['Grin', 'Jaw', 'Fangs', 'Decay'][Math.floor(Math.random() * 4)],
      },
    };
  });
}

export function ProjectPage({ projectId, onNavigateToNFT, onBack }: ProjectPageProps) {
  // Create base project from projectId - recalculate when projectId changes
  // 하드코딩 제거 - 모든 데이터는 실제 컨트랙트에서 가져옵니다
  const baseProject = useMemo(() => {
    // Create default project from projectId - 실제 데이터는 loadData에서 가져옵니다
    const blockchain = projectId.startsWith('0x') && projectId.length === 42 
      ? (projectId.toLowerCase().includes('kaia') ? 'kaia' : 'ethereum')
      : 'ethereum';
    return {
      ...defaultProject,
      name: projectId.length > 20 ? `${projectId.slice(0, 6)}...${projectId.slice(-4)}` : projectId,
      contractAddress: projectId,
      blockchain,
      image: DEFAULT_FALLBACK, // 실제 이미지는 IPFS에서 가져옵니다
      links: {
        ...defaultProject.links,
        scope: blockchain === 'kaia' ? `https://kaiascan.io/address/${projectId}`
          : blockchain === 'zora' ? `https://explore.zora.energy/address/${projectId}`
            : `https://etherscan.io/address/${projectId}`,
      },
    };
  }, [projectId]);
  const [project, setProject] = useState(baseProject);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sweepMode, setSweepMode] = useState(false);
  const [selectedNFTs, setSelectedNFTs] = useState<Set<string>>(new Set());
  const [expandedTraits, setExpandedTraits] = useState<Set<string>>(new Set());
  const [selectedTraits, setSelectedTraits] = useState<Record<string, Set<string>>>({});
  const [priceRange, setPriceRange] = useState<{ min?: number; max?: number }>({});
  const [allNFTs, setAllNFTs] = useState<NFTItem[]>([]);
  const [displayedNFTs, setDisplayedNFTs] = useState<NFTItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [sortBy, setSortBy] = useState<'price' | 'lastSale' | 'tokenId' | 'none'>('none');
  const [dataSource, setDataSource] = useState<'supabase' | 'contract' | 'mock' | null>(null);
  const [loadMessage, setLoadMessage] = useState<string | null>(null);
  const [projectDescription, setProjectDescription] = useState<string | null>(null);
  const ITEMS_PER_PAGE = 40;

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
      setLoading(true);
      
      setProject(baseProject);
      
      if (projectId.startsWith('0x') && projectId.length === 42) {
        let contractInfo: Awaited<ReturnType<typeof fetchContractData>> | null = null;
        let updatedProject = baseProject;
        
        try {
          const blockchain = baseProject.blockchain || 'ethereum';
          contractInfo = await fetchContractData(projectId, blockchain);
          let bannerImg = baseProject.banner;
          let profileImg = baseProject.image;
          
          try {
            const firstMeta = await fetchNFTMetadata(projectId, '1', blockchain);
            if (firstMeta) {
              if (firstMeta.description) {
                setProjectDescription(firstMeta.description);
              }
              if (firstMeta.image) {
                // IPFS CDN 사용 (캐싱 활성화)
                const working = await getIPFSImageUrl(firstMeta.image, {
                  timeout: 8000,
                  useCache: true, // CDN 캐싱 활성화
                });
                if (working) {
                  profileImg = working;
                  if (!bannerImg) bannerImg = working;
                }
              }
            }
          } catch (e) {
            console.warn('Failed to fetch first NFT metadata for image:', e);
          }
          
          const collectionStats = await fetchCollectionStats(projectId, blockchain);
          updatedProject = {
            ...baseProject,
            name: contractInfo.name || baseProject.name,
            totalSupply: contractInfo.totalSupply || baseProject.totalSupply || 0,
            contractAddress: projectId,
            blockchain,
            image: profileImg,
            banner: bannerImg,
            floorPrice: collectionStats.floorPrice > 0 ? collectionStats.floorPrice : baseProject.floorPrice,
            volume24h: collectionStats.volume24h > 0 ? collectionStats.volume24h : baseProject.volume24h,
            change24h: collectionStats.change24h !== 0 ? collectionStats.change24h : baseProject.change24h,
            listedCount: collectionStats.listedCount > 0 ? collectionStats.listedCount : baseProject.listedCount,
            owners: collectionStats.owners || baseProject.owners,
            links: {
              ...baseProject.links,
              scope: blockchain === 'kaia' ? `https://kaiascan.io/address/${projectId}`
                : blockchain === 'zora' ? `https://explore.zora.energy/address/${projectId}`
                  : `https://etherscan.io/address/${projectId}`,
            },
          };
          setProject(updatedProject);

          // Try Supabase first
          try {
            const supaResult = await fetchNFTsFromSupabase(projectId, 0, ITEMS_PER_PAGE);
            if (supaResult.nfts.length > 0) {
              const nftItems = supaResult.nfts.map(supabaseRowToNFT);
              setAllNFTs(nftItems);
              setDisplayedNFTs(nftItems);
              setHasMore(supaResult.hasMore);
              setDataSource('supabase');
              setLoadMessage(null);
              setLoading(false);
              return;
            }
            setLoadMessage('Supabase에 미러링된 NFT가 없어 목업 데이터를 사용합니다.');
          } catch (e) {
            console.error('Supabase load error, falling back to mock data', e);
            setLoadMessage('Supabase에서 데이터를 불러오지 못했습니다. 목업 데이터를 사용합니다.');
          }

          // Fallback: Generate mock NFTs with real IPFS images
          const totalSupply = contractInfo?.totalSupply || updatedProject.totalSupply || 0;
          const mockNFTs = await fetchRealNFTsFromContract(projectId, totalSupply, updatedProject, blockchain);
          setAllNFTs(mockNFTs);
          const initialDisplay = Math.min(ITEMS_PER_PAGE, mockNFTs.length);
          setDisplayedNFTs(mockNFTs.slice(0, initialDisplay));
          setHasMore(mockNFTs.length > initialDisplay);
          setDataSource('mock');
        } catch (e) {
          console.error('Contract data fetch error, using mock data', e);
          setLoadMessage('컨트랙트 데이터를 불러오지 못했습니다. 목업 데이터를 사용합니다.');
          
          const mockNFTs = await fetchRealNFTsFromContract(projectId, baseProject.totalSupply || 0, baseProject, baseProject.blockchain);
          setAllNFTs(mockNFTs);
          setDisplayedNFTs(mockNFTs.slice(0, ITEMS_PER_PAGE));
          setHasMore(false);
          setDataSource('mock');
        }
      } else {
        // Non‑contract projects – mock data
        const mockNFTs = await generateMockNFTs(projectId, baseProject.totalSupply || 0, baseProject, baseProject.blockchain);
        setAllNFTs(mockNFTs);
        setDisplayedNFTs(mockNFTs.slice(0, ITEMS_PER_PAGE));
        setHasMore(false);
        setDataSource('mock');
        setLoadMessage(null);
      }
      setLoading(false);
    };
    loadData();
  }, [projectId, baseProject]);

  // Update displayed NFTs when filtering or sorting changes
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
    
    // Apply pagination
    const currentCount = displayedNFTs.length;
    const nextCount = Math.max(currentCount, ITEMS_PER_PAGE);
    setDisplayedNFTs(toDisplay.slice(0, nextCount));
    setHasMore(nextCount < toDisplay.length);
  }, [filteredNFTs, sortBy]);

  // Load more NFTs (pagination)
  const loadMoreNFTs = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    if (projectId.startsWith('0x') && projectId.length === 42) {
      const currentCount = allNFTs.length;
      const supaResult = await fetchNFTsFromSupabase(projectId, currentCount, ITEMS_PER_PAGE);
      if (supaResult.nfts.length > 0) {
        const newItems = supaResult.nfts.map(supabaseRowToNFT);
        setAllNFTs(prev => [...prev, ...newItems]);
        setHasMore(supaResult.hasMore);
      } else {
        setHasMore(false);
      }
    } else {
      // For mock data, just show more from filtered list
      const nextCount = displayedNFTs.length + ITEMS_PER_PAGE;
      const toDisplay = filteredNFTs.slice(0, nextCount);
      if (toDisplay.length > displayedNFTs.length) {
        setDisplayedNFTs(toDisplay);
        setHasMore(nextCount < filteredNFTs.length);
      } else {
        setHasMore(false);
      }
    }
    setLoadingMore(false);
  }, [projectId, allNFTs.length, displayedNFTs.length, filteredNFTs, loadingMore, hasMore]);

  // Infinite scroll handler - improved with throttling
  useEffect(() => {
    let ticking = false;
    
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollHeight = document.documentElement.scrollHeight;
          const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
          const clientHeight = document.documentElement.clientHeight;
          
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
  }, [displayedNFTs.length, filteredNFTs.length, loadingMore, hasMore]);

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
                <h1 className="text-xl md:text-4xl truncate" style={{ fontFamily: 'serif' }}>{project.name}</h1>
                {project.blockchain && <BlockchainIcon blockchain={project.blockchain} size={20} className="opacity-80 md:w-6 md:h-6" />}
                <button className="text-gray-400 hover:text-[#00ff88] transition-colors flex-shrink-0"><Star className="w-4 h-4 md:w-6 md:h-6" /></button>
              </div>
              <p className="text-xs md:text-sm text-gray-400 hidden md:block">
                {projectDescription || 'By HODL.wiki Community'}
              </p>
            </div>
          </div>
          {/* Stats Row */}
          <div className="grid grid-cols-2 md:flex md:items-center gap-3 md:gap-8 mb-4 md:mb-6">
              {(() => {
                const effectiveTotal =
                  dataSource === 'mock'
                    ? allNFTs.length
                    : project.totalSupply;
                const listedPercent =
                  effectiveTotal && effectiveTotal > 0 && project.listedCount > 0
                    ? ((project.listedCount / effectiveTotal) * 100).toFixed(1)
                    : '-';
                const isMock = dataSource === 'mock';
                return (
                  <>
                    <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Floor Price
                      </div>
                      <div className="text-sm md:text-xl">
                        {isMock || project.floorPrice <= 0 ? '-' : `${project.floorPrice} POOP`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Items
                      </div>
                      <div className="text-sm md:text-xl">
                        {effectiveTotal ? effectiveTotal.toLocaleString() : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Total Volume
                      </div>
                      <div className="text-sm md:text-xl">
                        {isMock || project.volume24h <= 0 ? '-' : `${project.volume24h} POOP`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">
                        Listed
                      </div>
                      <div className="text-sm md:text-xl">
                        {isMock ? '-' : `${listedPercent}${listedPercent === '-' ? '' : '%'}`}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
            {/* Data source / load message */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {dataSource && (
                <span className="inline-flex items-center rounded-full border border-[#2a2a2a] px-2 py-1 text-[10px] md:text-xs text-gray-400">
                  Source:&nbsp;
                  <span className="text-gray-200">
                    {dataSource === 'supabase' && 'Supabase mirror'}
                    {dataSource === 'contract' && 'On-chain metadata'}
                    {dataSource === 'mock' && 'Mock collection'}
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
          <div className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24">
              <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-[#1a1a1a] border-b border-[#2a2a2a]">
                  <h3 className="text-sm">Filters</h3>
                </div>
                <div className="p-4 space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto">
                  <div>
                    <div className="text-sm mb-2">Price Range</div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Min"
                        value={priceRange.min || ''}
                        onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value ? parseFloat(e.target.value) : undefined }))}
                        className="flex-1 px-2 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-xs focus:outline-none focus:border-[#00ff88] min-w-0"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={priceRange.max || ''}
                        onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value ? parseFloat(e.target.value) : undefined }))}
                        className="flex-1 px-2 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-xs focus:outline-none focus:border-[#00ff88] min-w-0"
                      />
                    </div>
                  </div>
                  {traitCategories.map(category => {
                    const isExpanded = expandedTraits.has(category);
                    const valuesMap = traitValuesByCategory[category];
                    const values = valuesMap ? Array.from(valuesMap.entries()).sort((a, b) => b[1] - a[1]) : [];
                    
                    return (
                      <div key={category}>
                        <button
                          onClick={() => setExpandedTraits(prev => {
                            const s = new Set(prev);
                            if (s.has(category)) s.delete(category);
                            else s.add(category);
                            return s;
                          })}
                          className="w-full flex items-center justify-between py-2 hover:text-[#00ff88] transition-colors"
                        >
                          <span className="text-sm">{category}</span>
                          <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>
                        {isExpanded && values.length > 0 && (
                          <div className="pl-3 space-y-2 mt-2">
                            {values.map(([value, count]) => (
                              <label key={value} className="flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={selectedTraits[category]?.has(value) || false}
                                  onChange={() => toggleTrait(category, value)}
                                  className="accent-[#00ff88]"
                                />
                                <span className="text-gray-400 hover:text-gray-200 transition-colors">{value}</span>
                                <span className="ml-auto text-xs text-gray-600">{count}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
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
                      else onNavigateToNFT(projectId, nft.tokenId);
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
