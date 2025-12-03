import { TrendingUp, TrendingDown, Activity, Star, BadgeCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { fetchContractData, fetchCollectionStats } from '../utils/contractUtils';
import { BlockchainIcon } from './BlockchainIcon';
// Main page cover images (cover1-cover5)
import cover1 from '../../imports/cover1.png';
import cover2 from '../../imports/cover2.png';
import cover3 from '../../imports/cover3.png';
import cover4 from '../../imports/cover4.png';
import cover5 from '../../imports/cover5.png';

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
  onNavigateToNFT?: (projectId: string, tokenId: string) => void;
}

// Mock data for collections
const mockCollections: Collection[] = [
  {
    id: '0xbcafe3dca875b3b67a722ab73e971e0c73d14c34',
    name: 'Duckup',
    image: logoImage,
    // 온체인/마켓에서 불러오기 전까지는 의미 있는 숫자를 보여주지 않는다.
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

// Mock recent sales
const recentSales = [
  {
    id: 'dead-apes',
    collection: 'Deceased Apes Yacht Club',
    tokenId: '#4521',
    image: reaperDuckImage,
    price: 15.8,
    from: '0x1a2b...3c4d',
    to: '0x5e6f...7g8h',
    time: '2m ago',
    type: 'sale'
  },
  {
    id: 'ghost-punks',
    collection: 'Spectral Punks',
    tokenId: '#892',
    image: reaperDuckImage,
    price: 8.5,
    from: '0x9i0j...1k2l',
    to: '0x3m4n...5o6p',
    time: '4m ago',
    type: 'sale'
  },
  {
    id: 'tomb-dragons',
    collection: 'Crypt Dragons',
    tokenId: '#231',
    image: reaperDuckImage,
    price: 23.2,
    from: '0x7q8r...9s0t',
    to: '0x1u2v...3w4x',
    time: '7m ago',
    type: 'sale'
  },
  {
    id: 'zombie-kids',
    collection: 'Undead Doodles',
    tokenId: '#7821',
    image: reaperDuckImage,
    price: 3.3,
    from: '0x5y6z...7a8b',
    to: '0x9c0d...1e2f',
    time: '11m ago',
    type: 'sale'
  },
  {
    id: 'phantom-bears',
    collection: 'Phantom Bears',
    tokenId: '#1523',
    image: reaperDuckImage,
    price: 1.9,
    from: '0x3g4h...5i6j',
    to: '0x7k8l...9m0n',
    time: '15m ago',
    type: 'sale'
  },
  {
    id: 'bitcoin-clowns',
    collection: 'Bitcoin Clowns',
    tokenId: '#456',
    image: reaperDuckImage,
    price: 5.7,
    from: '0x1o2p...3q4r',
    to: '0x5s6t...7u8v',
    time: '18m ago',
    type: 'sale'
  },
];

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
  const [sortedCollections, setSortedCollections] = useState(mockCollections);
  const [currentSlide, setCurrentSlide] = useState(0);
  const totalSlides = 5;
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Load contract data and basic stats for contract address collections
  useEffect(() => {
    const loadContractData = async () => {
      const updatedCollections = await Promise.all(
        mockCollections.map(async (collection) => {
          // Check if collection ID is an Ethereum contract address
          if (collection.id.startsWith('0x') && collection.id.length === 42) {
            try {
              const blockchain = collection.blockchain || 'ethereum';
              const [contractData, collectionStats] = await Promise.all([
                fetchContractData(collection.id, blockchain),
                fetchCollectionStats(collection.id, blockchain),
              ]);

              // Update collection with contract data
              const newName = contractData.name &&
                contractData.name.trim() !== '' &&
                !contractData.name.match(/^0x[a-fA-F0-9]{4}\.\.\.[a-fA-F0-9]{4}$/) &&
                contractData.name !== collection.id
                ? contractData.name
                : collection.name;

              return {
                ...collection,
                name: newName,
                totalSupply: contractData.totalSupply > 0
                  ? contractData.totalSupply
                  : collection.totalSupply,
                image: collection.image,
                blockchain: collection.blockchain || 'ethereum',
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
      setSortedCollections(updatedCollections);
    };

    loadContractData();
  }, []);

  // Banner slides with project data
  const bannerSlides = [
    {
      image: cover1,
      color: '#00ff88',
      project: {
        name: 'Graveyard Guardians',
        creator: 'The Graveyard',
        floorPrice: 1.2,
        items: 8888,
        totalVolume: 5600,
        listedPercent: 18,
      }
    },
    {
      image: cover2,
      color: '#00ff88',
      project: {
        name: 'HODL Golf Club',
        creator: 'Diamond Hands',
        floorPrice: 2.5,
        items: 5000,
        totalVolume: 8900,
        listedPercent: 12,
      }
    },
    {
      image: cover3,
      color: '#00ff88',
      project: {
        name: 'Parallel Alpha',
        creator: 'Parallel',
        floorPrice: 0.0001,
        items: 6855623,
        totalVolume: 78000,
        listedPercent: 50,
      }
    },
    {
      image: cover4,
      color: '#00ff88',
      project: {
        name: 'Reaper Ducks',
        creator: 'The Graveyard',
        floorPrice: 0.85,
        items: 10000,
        totalVolume: 2340,
        listedPercent: 15,
      }
    },
    {
      image: cover5,
      color: '#00ff88',
      project: {
        name: 'Crypt Dragons',
        creator: 'HODL.wiki',
        floorPrice: 22.7,
        items: 5000,
        totalVolume: 445,
        listedPercent: 2.2,
      }
    },
  ];

  // Auto-advance carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev: number) => (prev + 1) % bannerSlides.length);
    }, 5000); // Change slide every 5 seconds

    return () => clearInterval(timer);
  }, [bannerSlides.length]);

  const handleSort = (field: 'volume' | 'floor' | 'change') => {
    setSortBy(field);
    const sorted = [...sortedCollections].sort((a, b) => {
      if (field === 'volume') return b.volume24h - a.volume24h;
      if (field === 'floor') return b.floorPrice - a.floorPrice;
      return b.change24h - a.change24h;
    });
    setSortedCollections(sorted);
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
          {bannerSlides.map((slide, index) => (
            <img
              key={index}
              src={slide.image}
              alt={slide.project.name}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${index === currentSlide ? 'opacity-100' : 'opacity-0'
                }`}
              onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
            />
          ))}
        </div>


        {/* Project Info Overlay - Bottom Left */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-8">
          <div className="container mx-auto">
            {bannerSlides.map((slide, index) => (
              <div
                key={index}
                className={`transition-opacity duration-500 ${index === currentSlide ? 'opacity-100' : 'opacity-0 absolute'
                  }`}
              >
                <div className="max-w-xl">
                  <h2 className="text-2xl md:text-4xl mb-2 flex items-center gap-2" style={{ fontFamily: 'serif' }}>
                    {slide.project.name}
                    <BadgeCheck className="w-4 h-4 md:w-6 md:h-6 text-[#00ff88]" />
                  </h2>
                  <p className="text-xs md:text-sm text-gray-400 mb-3 md:mb-4 flex items-center gap-1">
                    By {slide.project.creator}
                    <BadgeCheck className="w-2 h-2 md:w-3 md:h-3 text-[#00ff88]" />
                  </p>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 bg-black/60 backdrop-blur-sm rounded-lg border border-[#1a1a1a] p-3 md:p-4">
                    <div>
                      <div className="text-gray-500 uppercase mb-1">Floor Price</div>
                      <div className="text-[#00ff88]">
                        {slide.project.floorPrice < 0.01
                          ? `< ${slide.project.floorPrice.toFixed(4)} POOP`
                          : `${slide.project.floorPrice.toFixed(2)} POOP`
                        }
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 uppercase mb-1">Items</div>
                      <div>{slide.project.items.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-gray-500 uppercase mb-1">Total Volume</div>
                      <div>{slide.project.totalVolume.toLocaleString()}K POOP</div>
                    </div>
                    <div>
                      <div className="text-gray-500 uppercase mb-1">Listed</div>
                      <div>{slide.project.listedPercent}%</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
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
                <img
                  src={project.image}
                  alt={project.name}
                  className="w-16 h-16 rounded-lg object-cover border border-[#2a2a2a]"
                  onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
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
                  <img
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
                    <img
                      src={collection.image}
                      alt={collection.name}
                      className="w-12 h-12 rounded-lg object-cover"
                      onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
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
                    onClick={() => onNavigateToNFT ? onNavigateToNFT(sale.id, sale.tokenId) : onNavigateToProject(sale.id)}
                    className="w-full px-3 md:px-6 py-3 md:py-4 hover:bg-[#1a1a1a] transition-colors"
                  >
                    <div className="flex items-center gap-3 md:gap-4">
                      {/* NFT Image */}
                      <img
                        src={sale.image}
                        alt={`${sale.collection} ${sale.tokenId}`}
                        className="w-12 h-12 md:w-16 md:h-16 rounded-lg object-cover border border-[#2a2a2a]"
                        onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
                      />

                      {/* Info Section */}
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="hover:text-[#00ff88] transition-colors truncate text-sm md:text-base">
                            {sale.collection}
                          </span>
                          <span className="text-gray-500 text-xs md:text-sm whitespace-nowrap">{sale.tokenId}</span>
                        </div>
                        <div className="hidden md:flex items-center gap-3 text-xs text-gray-500">
                          <span>From <span className="text-gray-400">{sale.from}</span></span>
                          <span>→</span>
                          <span>To <span className="text-gray-400">{sale.to}</span></span>
                        </div>
                        <div className="md:hidden text-xs text-gray-500">
                          {sale.time}
                        </div>
                      </div>

                      {/* Price and Time */}
                      <div className="text-right">
                        <div className="text-[#00ff88] mb-1 text-sm md:text-base">
                          {sale.price} POOP
                        </div>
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