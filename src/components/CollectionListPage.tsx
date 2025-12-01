import { ArrowLeft, TrendingUp, TrendingDown, Star, BadgeCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import reaperDuckImage from '/imports/reaper-duck.png';
import techDuckImage from '/imports/tech-duck.png';
import golfDuck2Image from '/imports/golf-duck-2.png';
import heartGnomeImage from '/imports/heart-gnome.png';
import phantomBearImage from '/imports/phantom-bear.png';
import golfDuckImage from '/imports/golf-duck.png';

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
}

interface CollectionListPageProps {
  onBack: () => void;
  onNavigateToProject: (projectId: string) => void;
}

// Mock data for collections
const collections: Collection[] = [
  {
    id: 'dead-apes',
    name: 'Deceased Apes Yacht Club',
    image: reaperDuckImage,
    floorPrice: 15.4,
    volume24h: 342.8,
    change24h: -12.4,
    listedCount: 234,
    totalSupply: 10000,
    dormantDays: 7,
  },
  {
    id: 'ghost-punks',
    name: 'Spectral Punks',
    image: techDuckImage,
    floorPrice: 8.2,
    volume24h: 156.3,
    change24h: 5.7,
    listedCount: 567,
    totalSupply: 10000,
    dormantDays: 2,
  },
  {
    id: 'zombie-kids',
    name: 'Undead Doodles',
    image: golfDuck2Image,
    floorPrice: 3.1,
    volume24h: 89.4,
    change24h: -3.2,
    listedCount: 892,
    totalSupply: 8888,
    dormantDays: 14,
  },
  {
    id: 'tomb-dragons',
    name: 'Crypt Dragons',
    image: heartGnomeImage,
    floorPrice: 22.7,
    volume24h: 445.1,
    change24h: 18.3,
    listedCount: 112,
    totalSupply: 5000,
    dormantDays: 0,
  },
  {
    id: 'phantom-bears',
    name: 'Phantom Bears',
    image: phantomBearImage,
    floorPrice: 1.8,
    volume24h: 34.2,
    change24h: -8.9,
    listedCount: 1234,
    totalSupply: 10000,
    dormantDays: 30,
  },
  {
    id: 'skeletal-birds',
    name: 'Bone Birds',
    image: golfDuckImage,
    floorPrice: 0.4,
    volume24h: 12.1,
    change24h: 2.1,
    listedCount: 3421,
    totalSupply: 10000,
    dormantDays: 45,
  },
];

export function CollectionListPage({ onBack, onNavigateToProject }: CollectionListPageProps) {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'floor' | 'volume' | 'change'>('volume');

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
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

  const sortedCollections = [...collections].sort((a, b) => {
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
                  className="w-16 h-16 rounded-lg object-cover border border-[#2a2a2a]"
                />
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="hover:text-[#00ff88] transition-colors">
                      {collection.name}
                    </div>
                    <BadgeCheck className="w-3 h-3 text-[#00ff88]" />
                  </div>
                  <div className="text-xs text-gray-500 mb-2">
                    {collection.totalSupply.toLocaleString()} items
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-gray-500">Floor: </span>
                      <span className="text-[#00ff88]">{collection.floorPrice.toFixed(2)} Ξ</span>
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
                    className="w-12 h-12 rounded-lg object-cover border border-[#2a2a2a]"
                  />
                  <div>
                    <div className="hover:text-[#00ff88] transition-colors flex items-center gap-1.5">
                      {collection.name}
                      <BadgeCheck className="w-4 h-4 text-[#00ff88]" />
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {collection.totalSupply.toLocaleString()} items
                    </div>
                  </div>
                </button>

                <div className="w-32 flex items-center">
                  <div>
                    <div className="text-[#00ff88]">
                      {collection.floorPrice.toFixed(2)} Ξ
                    </div>
                    <div className="text-xs text-gray-500">
                      ${(collection.floorPrice * 2000).toFixed(0)}
                    </div>
                  </div>
                </div>

                <div className="w-32 flex items-center">
                  <div>
                    <div>{collection.volume24h.toFixed(1)} Ξ</div>
                    <div className="text-xs text-gray-500">
                      ${(collection.volume24h * 2000).toFixed(0)}
                    </div>
                  </div>
                </div>

                <div className="w-32 flex items-center">
                  <div className={`flex items-center gap-1 ${
                    collection.change24h > 0 ? 'text-green-500' : 'text-red-500'
                  }`}>
                    {collection.change24h > 0 ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    <span>{Math.abs(collection.change24h).toFixed(1)}%</span>
                  </div>
                </div>

                <div className="w-28 flex items-center">
                  <div className="text-sm text-gray-400">
                    {collection.dormantDays === 0 ? (
                      <span className="text-[#00ff88]">Fucking alive!!</span>
                    ) : (
                      <span>{collection.dormantDays}d ago</span>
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
      </div>
    </div>
  );
}
