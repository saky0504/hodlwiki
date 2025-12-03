import { ArrowLeft, TrendingUp, TrendingDown, Star, BadgeCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { fetchContractData, fetchNFTMetadata, fetchImageFromIPFSGateways, fetchCollectionStats } from '../utils/contractUtils';
import { BlockchainIcon } from './BlockchainIcon';
import logoImage from '../../imports/logo.png';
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

interface CollectionListPageProps {
  onBack: () => void;
  onNavigateToProject: (projectId: string) => void;
}

// Mock data for collections
const collections: Collection[] = [
  {
    id: '0xbcafe3dca875b3b67a722ab73e971e0c73d14c34',
    name: 'Duckup',
    image: logoImage,
    floorPrice: 0,
    volume24h: 0,
    change24h: 0,
    listedCount: 0,
    totalSupply: 0,
    dormantDays: 0,
    blockchain: 'zora',
  },
  {
    id: '0x8f5aa6b6dcd2d952a22920e8fe3f798471d05901',
    name: '0x8f5a...5901',
    image: logoImage,
    floorPrice: 0,
    volume24h: 0,
    change24h: 0,
    listedCount: 0,
    totalSupply: 0,
    dormantDays: 0,
    blockchain: 'kaia',
  },
  {
    id: '0x46dbdc7965cf3cd2257c054feab941a05ff46488',
    name: '0x46db...6488',
    image: logoImage,
    floorPrice: 0,
    volume24h: 0,
    change24h: 0,
    listedCount: 0,
    totalSupply: 0,
    dormantDays: 0,
    blockchain: 'kaia',
  },
  {
    id: '0xd643bb39f81ff9079436f726d2ed27abc547cb38',
    name: '0xd643...cb38',
    image: logoImage,
    floorPrice: 0,
    volume24h: 0,
    change24h: 0,
    listedCount: 0,
    totalSupply: 0,
    dormantDays: 0,
    blockchain: 'kaia',
  },
  {
    id: '0xce70eef5adac126c37c8bc0c1228d48b70066d03',
    name: '0xce70...6d03',
    image: logoImage,
    floorPrice: 0,
    volume24h: 0,
    change24h: 0,
    listedCount: 0,
    totalSupply: 0,
    dormantDays: 0,
    blockchain: 'kaia',
  },
  {
    id: '0x46fdfcb3cd89a1c54d36ee83a4adc184747b40d9',
    name: '0x46fd...40d9',
    image: logoImage,
    floorPrice: 0,
    volume24h: 0,
    change24h: 0,
    listedCount: 0,
    totalSupply: 0,
    dormantDays: 0,
    blockchain: 'ethereum',
  },
];

export function CollectionListPage({ onBack, onNavigateToProject }: CollectionListPageProps) {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'floor' | 'volume' | 'change'>('volume');
  const [collectionsState, setCollectionsState] = useState(collections);

  // Load contract data for contract address collections
  useEffect(() => {
    const loadContractData = async () => {
      const updatedCollections = await Promise.all(
        collections.map(async (collection) => {
          // Check if collection ID is an Ethereum contract address
          if (collection.id.startsWith('0x') && collection.id.length === 42) {
            try {
              const blockchain = collection.blockchain || 'ethereum';
              const [contractData, collectionStats] = await Promise.all([
                fetchContractData(collection.id, blockchain),
                fetchCollectionStats(collection.id, blockchain),
              ]);
              
              // Fetch first NFT metadata to get thumbnail image
              // Try multiple token IDs in case token ID 1 doesn't exist
              let thumbnailImage = collection.image;
              let imageFound = false;
              const tokenIdsToTry = ['1', '0', '2', '3', '10', '100'];
              
              for (const tryTokenId of tokenIdsToTry) {
                try {
                  // Add delay to avoid rate limiting and reduce CORS errors
                  await new Promise(resolve => setTimeout(resolve, 300));
                  const nft = await fetchNFTMetadata(collection.id, tryTokenId, blockchain);
                  if (nft && nft.image) {
                    // Try multiple IPFS gateways and verify image loads
                    const workingImageUrl = await fetchImageFromIPFSGateways(nft.image);
                    if (workingImageUrl) {
                      thumbnailImage = workingImageUrl;
                      imageFound = true;
                      break;
                    }
                  }
                } catch (e) {
                  // Try next token ID
                  continue;
                }
              }
              
              // Update collection with contract data
              const newName = contractData.name && 
                contractData.name.trim() !== '' && 
                !contractData.name.match(/^0x[a-fA-F0-9]{4}\.\.\.[a-fA-F0-9]{4}$/) &&
                contractData.name !== collection.id
                ? contractData.name 
                : collection.name;
              
              const newImage = imageFound && thumbnailImage ? thumbnailImage : collection.image;
              
              return {
                ...collection,
                name: newName,
                totalSupply: contractData.totalSupply > 0 
                  ? contractData.totalSupply 
                  : collection.totalSupply,
                image: newImage,
                blockchain: blockchain,
                // Update with real stats if available
                floorPrice: collectionStats.floorPrice > 0 ? collectionStats.floorPrice : collection.floorPrice,
                volume24h: collectionStats.volume24h > 0 ? collectionStats.volume24h : collection.volume24h,
                change24h: collectionStats.change24h !== 0 ? collectionStats.change24h : collection.change24h,
                listedCount: collectionStats.listedCount > 0 ? collectionStats.listedCount : collection.listedCount,
                dormantDays: collectionStats.dormantDays !== undefined ? collectionStats.dormantDays : collection.dormantDays,
              };
                  } catch (error) {
                    // Silently handle errors - use original collection data
                    return collection;
            }
          }
          return collection;
        })
      );
      setCollectionsState(updatedCollections);
    };

    loadContractData();
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(id)) {
        newFavorites.delete(id);
      } else {
        newFavorites.add(id);
      }
      return newFavorites;
    });
  };

  const handleSort = (type: 'floor' | 'volume' | 'change') => {
    setSortBy(type);
  };

  const sortedCollections = [...collectionsState].sort((a, b) => {
    switch (sortBy) {
      case 'floor':
        return b.floorPrice - a.floorPrice;
      case 'volume':
        return b.volume24h - a.volume24h;
      case 'change':
        return b.change24h - a.change24h;
      default:
        return 0;
    }
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="container mx-auto px-3 md:px-4 py-6 md:py-8">
        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-[#00ff88] transition-colors mb-6 md:mb-8"
        >
          <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          <span className="text-sm md:text-base">Back to Graveyard</span>
        </button>

        {/* Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-3xl md:text-4xl mb-2" style={{ fontFamily: 'serif' }}>
            Collection
          </h1>
          <p className="text-sm md:text-base text-gray-400">
            There are very few places where you can see images of these guys anymore.
          </p>
        </div>

        {/* Mobile View - Card Layout */}
        <div className="md:hidden space-y-3">
          {sortedCollections.map((collection) => (
            <button
              key={collection.id}
              onClick={() => onNavigateToProject(collection.id)}
              className="w-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-4 hover:border-[#00ff88] transition-colors"
            >
              <div className="flex gap-3">
                <img
                  src={collection.image}
                  alt={collection.name}
                  className="w-16 h-16 rounded-lg object-cover"
                  onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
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
        <div className="hidden md:block bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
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
            {sortedCollections.map((collection) => (
              <div
                key={collection.id}
                className="grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] gap-4 px-6 py-4 hover:bg-[#1a1a1a] transition-colors"
              >
                <div className="w-8 flex items-center">
                  <button
                    className={`transition-colors ${
                      favorites.has(collection.id) 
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
                  <img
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
                    {collection.dormantDays > 0 ? (
                      <span>{collection.dormantDays}d ago</span>
                    ) : (
                      <span>-</span>
                    )}
                  </div>
                </div>

                <div className="w-20 flex items-center justify-end text-gray-400 text-sm">
                  {collection.listedCount > 0 ? collection.listedCount : '-'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
