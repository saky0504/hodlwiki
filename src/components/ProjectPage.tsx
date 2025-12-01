import { Star, Grid, List, ShoppingCart, ChevronDown, Globe, X, MessageCircle, ExternalLink, Share2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import reaperDuckImage from '/imports/reaper-duck.png';
import techDuckImage from '/imports/tech-duck.png';
import golfDuck2Image from '/imports/golf-duck-2.png';
import bitcoinClownImage from '/imports/bitcoin-clown.png';
import heartGnomeImage from '/imports/heart-gnome.png';
import phantomBearImage from '/imports/phantom-bear.png';

interface NFTItem {
  tokenId: string;
  name: string;
  image: string;
  price: number;
  lastSale?: number; // Last sale price, undefined if never sold
  traits: Record<string, string>;
}

interface ProjectPageProps {
  projectId: string;
  onNavigateToNFT: (projectId: string, tokenId: string) => void;
}

// Mock project data
const projectData: Record<string, any> = {
  'dead-apes': {
    name: 'Deceased Apes Yacht Club',
    banner: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&h=300&fit=crop',
    floorPrice: 15.4,
    volume24h: 342.8,
    change24h: -12.4,
    listedCount: 234,
    totalSupply: 10000,
    owners: 6543,
    image: reaperDuckImage,
    links: {
      website: 'https://example.com',
      twitter: 'https://twitter.com/example',
      discord: 'https://discord.gg/example',
      scope: 'https://scope.example.com',
    },
  },
  'ghost-punks': {
    name: 'Spectral Punks',
    banner: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=1200&h=300&fit=crop',
    floorPrice: 8.2,
    volume24h: 156.3,
    change24h: 5.7,
    listedCount: 567,
    totalSupply: 10000,
    owners: 5432,
    image: techDuckImage,
    links: {
      website: 'https://example.com',
      twitter: 'https://twitter.com/example',
      discord: 'https://discord.gg/example',
      scope: 'https://scope.example.com',
    },
  },
  'zombie-kids': {
    name: 'Undead Doodles',
    banner: 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=1200&h=300&fit=crop',
    floorPrice: 3.1,
    volume24h: 89.4,
    change24h: -3.2,
    listedCount: 892,
    totalSupply: 8888,
    owners: 4321,
    image: golfDuck2Image,
    links: {
      website: 'https://example.com',
      twitter: 'https://twitter.com/example',
      discord: 'https://discord.gg/example',
      scope: 'https://scope.example.com',
    },
  },
  'bitcoin-clowns': {
    name: 'Bitcoin Clowns',
    banner: 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=1200&h=300&fit=crop',
    floorPrice: 5.6,
    volume24h: 120.7,
    change24h: 2.3,
    listedCount: 678,
    totalSupply: 5000,
    owners: 3456,
    image: bitcoinClownImage,
    links: {
      website: 'https://example.com',
      twitter: 'https://twitter.com/example',
      discord: 'https://discord.gg/example',
      scope: 'https://scope.example.com',
    },
  },
  'heart-gnomes': {
    name: 'Heart Gnomes',
    banner: 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=1200&h=300&fit=crop',
    floorPrice: 7.8,
    volume24h: 180.5,
    change24h: 4.1,
    listedCount: 789,
    totalSupply: 6000,
    owners: 4567,
    image: heartGnomeImage,
    links: {
      website: 'https://example.com',
      twitter: 'https://twitter.com/example',
      discord: 'https://discord.gg/example',
      scope: 'https://scope.example.com',
    },
  },
  'tomb-dragons': {
    name: 'Crypt Dragons',
    banner: heartGnomeImage,
    floorPrice: 22.7,
    volume24h: 445.1,
    change24h: 18.3,
    listedCount: 112,
    totalSupply: 5000,
    owners: 6543,
    image: heartGnomeImage,
    links: {
      website: 'https://example.com',
      twitter: 'https://twitter.com/example',
      discord: 'https://discord.gg/example',
      scope: 'https://scope.example.com',
    },
  },
  'phantom-bears': {
    name: 'Phantom Bears',
    banner: phantomBearImage,
    floorPrice: 18.5,
    volume24h: 320.4,
    change24h: 10.2,
    listedCount: 150,
    totalSupply: 4000,
    owners: 5000,
    image: phantomBearImage,
    links: {
      website: 'https://example.com',
      twitter: 'https://twitter.com/example',
      discord: 'https://discord.gg/example',
      scope: 'https://scope.example.com',
    },
  },
};

// Generate NFTs based on projectId
const generateNFTsForProject = (projectId: string): NFTItem[] => {
  const project = projectData[projectId] || projectData['dead-apes'];
  return Array.from({ length: 24 }, (_, i) => {
    const hasLastSale = Math.random() > 0.3; // 70% chance of having a last sale
    return {
      tokenId: `${4500 + i}`,
      name: `${project.name} #${4500 + i}`,
      image: project.image,
      price: project.floorPrice + (Math.random() * 10 - 5),
      lastSale: hasLastSale ? project.floorPrice + (Math.random() * 10 - 5) : undefined,
      traits: {
        Background: ['Gray', 'Blue', 'Green', 'Purple'][Math.floor(Math.random() * 4)],
        Fur: ['Brown', 'Black', 'Gold', 'Zombie'][Math.floor(Math.random() * 4)],
        Eyes: ['Hollow', 'Spectral', 'Dead', 'Glowing'][Math.floor(Math.random() * 4)],
        Mouth: ['Grin', 'Jaw', 'Fangs', 'Decay'][Math.floor(Math.random() * 4)],
      },
    };
  });
};

const traitCategories = ['Background', 'Fur', 'Eyes', 'Mouth'];

export function ProjectPage({ projectId, onNavigateToNFT }: ProjectPageProps) {
  const project = projectData[projectId] || projectData['dead-apes'];
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sweepMode, setSweepMode] = useState(false);
  const [selectedNFTs, setSelectedNFTs] = useState<Set<string>>(new Set());
  const [expandedTraits, setExpandedTraits] = useState<Set<string>>(new Set(['Background', 'Fur']));
  const [selectedTraits, setSelectedTraits] = useState<Record<string, Set<string>>>({});

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const toggleTrait = (category: string, value: string) => {
    setSelectedTraits((prev: Record<string, Set<string>>) => {
      const newTraits = { ...prev };
      if (!newTraits[category]) {
        newTraits[category] = new Set();
      }
      if (newTraits[category].has(value)) {
        newTraits[category].delete(value);
      } else {
        newTraits[category].add(value);
      }
      return newTraits;
    });
  };

  const toggleNFTSelection = (tokenId: string) => {
    setSelectedNFTs((prev: Set<string>) => {
      const newSet = new Set(prev);
      if (newSet.has(tokenId)) {
        newSet.delete(tokenId);
      } else {
        newSet.add(tokenId);
      }
      return newSet;
    });
  };

  const mockNFTs = generateNFTsForProject(projectId);

  const totalSelectedValue: number = Array.from<string>(selectedNFTs).reduce((sum: number, tokenId: string) => {
    const nft = mockNFTs.find(n => n.tokenId === tokenId);
    return sum + (nft?.price || 0);
  }, 0);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Banner Section */}
      <div className="relative h-[200px] md:h-[300px] overflow-hidden bg-[#0f0f0f]">
        <img
          src={project.banner}
          alt={project.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        
        {/* Project Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-3 md:p-8">
          <div className="container mx-auto">
            <div className="flex items-end gap-3 md:gap-6 mb-3 md:mb-4">
              {/* Profile Image */}
              <img
                src={project.image}
                alt={project.name}
                className="w-16 h-16 md:w-24 md:h-24 rounded-lg border-2 md:border-4 border-[#00ff88] object-cover flex-shrink-0"
              />
              
              {/* Collection Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 md:gap-3 mb-1 md:mb-2">
                  <h1 className="text-xl md:text-4xl truncate" style={{ fontFamily: 'serif' }}>
                    {project.name}
                  </h1>
                  <button className="text-gray-400 hover:text-[#00ff88] transition-colors flex-shrink-0">
                    <Star className="w-4 h-4 md:w-6 md:h-6" />
                  </button>
                </div>
                <p className="text-xs md:text-sm text-gray-400 hidden md:block">
                  By HODL.wiki Community
                </p>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 md:flex md:items-center gap-3 md:gap-8 mb-3 md:mb-4">
              <div>
                <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">Floor Price</div>
                <div className="text-sm md:text-xl">{project.floorPrice} POOP</div>
              </div>

              <div>
                <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">Items</div>
                <div className="text-sm md:text-xl">{project.totalSupply.toLocaleString()}</div>
              </div>

              <div>
                <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">Total Volume</div>
                <div className="text-sm md:text-xl">{project.volume24h} POOP</div>
              </div>

              <div>
                <div className="text-[10px] md:text-xs text-gray-400 mb-1 uppercase tracking-wide">Listed</div>
                <div className="text-sm md:text-xl">{((project.listedCount / project.totalSupply) * 100).toFixed(1)}%</div>
              </div>
            </div>

            {/* Links Section */}
            {project.links && (
              <div className="flex flex-wrap items-center gap-2 md:gap-3">
                {project.links.website && (
                  <div className="relative group">
                    <a
                      href={project.links.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors"
                      aria-label="Website"
                    >
                      <Globe className="w-5 h-5" />
                    </a>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg text-xs whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none z-10 shadow-lg">
                      <div className="text-[#00ff88] mb-1">Website</div>
                      <div className="text-gray-400 text-[10px] max-w-[200px] truncate">{project.links.website}</div>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-[#0f0f0f] border-r border-b border-[#2a2a2a] rotate-45"></div>
                    </div>
                  </div>
                )}
                {project.links.twitter && (
                  <div className="relative group">
                    <a
                      href={project.links.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors"
                      aria-label="X (Twitter)"
                    >
                      <X className="w-5 h-5" />
                    </a>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg text-xs whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none z-10 shadow-lg">
                      <div className="text-[#00ff88] mb-1">X (Twitter)</div>
                      <div className="text-gray-400 text-[10px] max-w-[200px] truncate">{project.links.twitter}</div>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-[#0f0f0f] border-r border-b border-[#2a2a2a] rotate-45"></div>
                    </div>
                  </div>
                )}
                {project.links.discord && (
                  <div className="relative group">
                    <a
                      href={project.links.discord}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors"
                      aria-label="Discord"
                    >
                      <MessageCircle className="w-5 h-5" />
                    </a>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg text-xs whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none z-10 shadow-lg">
                      <div className="text-[#00ff88] mb-1">Discord</div>
                      <div className="text-gray-400 text-[10px] max-w-[200px] truncate">{project.links.discord}</div>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-[#0f0f0f] border-r border-b border-[#2a2a2a] rotate-45"></div>
                    </div>
                  </div>
                )}
                {project.links.scope && (
                  <div className="relative group">
                    <a
                      href={project.links.scope}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors"
                      aria-label="Scope"
                    >
                      <ExternalLink className="w-5 h-5" />
                    </a>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg text-xs whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none z-10 shadow-lg">
                      <div className="text-[#00ff88] mb-1">Scope</div>
                      <div className="text-gray-400 text-[10px] max-w-[200px] truncate">{project.links.scope}</div>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-[#0f0f0f] border-r border-b border-[#2a2a2a] rotate-45"></div>
                    </div>
                  </div>
                )}
                <div className="relative group">
                  <button
                    onClick={() => {
                      const currentUrl = window.location.href;
                      if (navigator.share) {
                        navigator.share({
                          title: project.name,
                          url: currentUrl,
                        });
                      } else {
                        navigator.clipboard.writeText(currentUrl);
                        // TODO: Add toast notification
                      }
                    }}
                    className="flex items-center justify-center w-10 h-10 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] hover:text-[#00ff88] transition-colors"
                    aria-label="Share"
                  >
                    <Share2 className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg text-xs whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none z-10 shadow-lg">
                    <div className="text-[#00ff88] mb-1">Share Project</div>
                    <div className="text-gray-400 text-[10px]">Share this project page</div>
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-[#0f0f0f] border-r border-b border-[#2a2a2a] rotate-45"></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-3 md:px-4 py-4 md:py-6">
        <div className="flex gap-4 md:gap-6">
          {/* Left Sidebar - Autopsy Report (Filters) - Hidden on mobile */}
          <div className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24">
              <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-[#1a1a1a] border-b border-[#2a2a2a]">
                  <h3 className="text-sm">Filters</h3>
                </div>

                <div className="p-4 space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto">
                  {/* Price Range */}
                  <div>
                    <div className="text-sm mb-2">Price Range</div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Min"
                        className="flex-1 px-2 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-xs focus:outline-none focus:border-[#00ff88] min-w-0"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        className="flex-1 px-2 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded text-xs focus:outline-none focus:border-[#00ff88] min-w-0"
                      />
                    </div>
                  </div>

                  {/* Trait Filters */}
                  {traitCategories.map(category => {
                    const isExpanded = expandedTraits.has(category);
                    const values = ['Value 1', 'Value 2', 'Value 3', 'Value 4'];
                    
                    return (
                      <div key={category}>
                        <button
                          onClick={() => {
                            setExpandedTraits((prev: Set<string>) => {
                              const newSet = new Set(prev);
                              if (newSet.has(category)) {
                                newSet.delete(category);
                              } else {
                                newSet.add(category);
                              }
                              return newSet;
                            });
                          }}
                          className="w-full flex items-center justify-between py-2 hover:text-[#00ff88] transition-colors"
                        >
                          <span className="text-sm">{category}</span>
                          <ChevronDown className={`w-4 h-4 transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`} />
                        </button>
                        
                        {isExpanded && (
                          <div className="pl-3 space-y-2 mt-2">
                            {values.map(value => (
                              <label key={value} className="flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={selectedTraits[category]?.has(value) || false}
                                  onChange={() => toggleTrait(category, value)}
                                  className="accent-[#00ff88]"
                                />
                                <span className="text-gray-400 hover:text-gray-200 transition-colors">
                                  {value}
                                </span>
                                <span className="ml-auto text-xs text-gray-600">
                                  {Math.floor(Math.random() * 500)}
                                </span>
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
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs md:text-sm text-gray-400">
                {mockNFTs.length} items
              </div>

              <div className="flex items-center gap-2 md:gap-3">
                <button
                  onClick={() => setSweepMode(!sweepMode)}
                  className={`px-2 md:px-4 py-2 rounded-lg border transition-colors text-xs md:text-sm ${
                    sweepMode
                      ? 'bg-[#00ff88] text-black border-[#00ff88]'
                      : 'bg-[#1a1a1a] border-[#2a2a2a] hover:border-[#00ff88]'
                  }`}
                >
                  <ShoppingCart className="w-3 h-3 md:w-4 md:h-4 inline mr-1 md:mr-2" />
                  <span className="hidden sm:inline">Sweep Mode</span>
                  <span className="sm:hidden">Sweep</span>
                </button>

                <div className="flex gap-1 bg-[#1a1a1a] rounded-lg p-1 border border-[#2a2a2a]">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded transition-colors ${
                      viewMode === 'grid' ? 'bg-[#2a2a2a]' : 'hover:bg-[#2a2a2a]'
                    }`}
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded transition-colors ${
                      viewMode === 'list' ? 'bg-[#2a2a2a]' : 'hover:bg-[#2a2a2a]'
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* NFT Grid */}
            <div className={viewMode === 'grid' 
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4' 
              : 'space-y-2'
            }>
              {mockNFTs.map(nft => (
                <div
                  key={nft.tokenId}
                  className={`bg-[#0f0f0f] border rounded-lg overflow-hidden hover:border-[#00ff88] transition-colors cursor-pointer ${
                    selectedNFTs.has(nft.tokenId) 
                      ? 'border-[#00ff88] ring-2 ring-[#00ff88] ring-opacity-20' 
                      : 'border-[#1a1a1a]'
                  }`}
                  onClick={() => {
                    if (sweepMode) {
                      toggleNFTSelection(nft.tokenId);
                    } else {
                      onNavigateToNFT(projectId, nft.tokenId);
                    }
                  }}
                >
                  <div className="aspect-square relative">
                    <img
                      src={nft.image}
                      alt={nft.name}
                      className="w-full h-full object-cover"
                    />
                    {sweepMode && (
                      <div className={`absolute top-2 right-2 w-5 h-5 md:w-6 md:h-6 rounded border-2 flex items-center justify-center ${
                        selectedNFTs.has(nft.tokenId)
                          ? 'bg-[#00ff88] border-[#00ff88]'
                          : 'bg-black/50 border-white/50'
                      }`}>
                        {selectedNFTs.has(nft.tokenId) && (
                          <span className="text-black text-[10px] md:text-xs">✓</span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="p-2 md:p-3">
                    <div className="text-xs md:text-sm mb-1 truncate">{nft.name}</div>
                    <div className="flex items-center justify-between">
                      <div className="text-xs md:text-sm text-[#00ff88]">{nft.price.toFixed(2)}</div>
                      {nft.lastSale !== undefined && (
                        <div className="text-[10px] md:text-xs text-gray-500">
                          Last Sale: {nft.lastSale.toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sweep Mode Footer */}
      {sweepMode && selectedNFTs.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-[#0f0f0f] border-t border-[#1a1a1a] py-3 md:py-4 z-50">
          <div className="container mx-auto px-3 md:px-4 flex items-center justify-between">
            <div>
              <div className="text-xs md:text-sm text-gray-400">
                {selectedNFTs.size} items selected
              </div>
              <div className="text-lg md:text-xl text-[#00ff88]">
                {totalSelectedValue.toFixed(2)} Ξ
              </div>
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