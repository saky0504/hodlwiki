import { Wallet, TrendingUp, Star, Clock, Grid, List, Tag } from 'lucide-react';
import { useState, useEffect } from 'react';
import reaperDuckImage from '../../imports/reaper-duck.png';
import techDuckImage from '../../imports/tech-duck.png';
import golfDuck2Image from '../../imports/golf-duck-2.png';
import logoImage from '../../imports/logo.png';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';

interface MyPageProps {
  onNavigateToNFT: (projectId: string, tokenId: string) => void;
  onNavigateToProject: (projectId: string) => void;
}

interface OwnedNFT {
  id: string;
  projectId: string;
  tokenId: string;
  name: string;
  collection: string;
  image: string;
  floorPrice: number;
  lastPrice: number;
  listed: boolean;
  listedPrice?: number;
}

interface WatchedCollection {
  id: string;
  name: string;
  image: string;
  floorPrice: number;
  change24h: number;
  watching: boolean;
}

interface WatchedNFT {
  id: string;
  projectId: string;
  tokenId: string;
  name: string;
  collection: string;
  image: string;
  currentPrice: number;
  lastChecked: string;
}

interface Activity {
  id: string;
  type: 'purchase' | 'sale' | 'listing' | 'offer';
  item: string;
  price: number;
  time: string;
}

// Mock data
const mockOwnedNFTs: OwnedNFT[] = [
  {
    id: '1',
    projectId: 'dead-apes',
    tokenId: '4521',
    name: 'Deceased Ape #4521',
    collection: 'Deceased Apes Yacht Club',
    image: reaperDuckImage,
    floorPrice: 15.4,
    lastPrice: 14.2,
    listed: false,
  },
  {
    id: '2',
    projectId: 'ghost-punks',
    tokenId: '892',
    name: 'Spectral Punk #892',
    collection: 'Spectral Punks',
    image: techDuckImage,
    floorPrice: 8.2,
    lastPrice: 7.8,
    listed: true,
    listedPrice: 9.5,
  },
  {
    id: '3',
    projectId: 'tomb-dragons',
    tokenId: '231',
    name: 'Crypt Dragon #231',
    collection: 'Crypt Dragons',
    image: reaperDuckImage,
    floorPrice: 22.7,
    lastPrice: 21.5,
    listed: false,
  },
];

const mockWatchedCollections: WatchedCollection[] = [
  {
    id: 'dead-apes',
    name: 'Deceased Apes Yacht Club',
    image: reaperDuckImage,
    floorPrice: 15.4,
    change24h: -12.4,
    watching: true,
  },
  {
    id: 'tomb-dragons',
    name: 'Crypt Dragons',
    image: reaperDuckImage,
    floorPrice: 22.7,
    change24h: 18.3,
    watching: true,
  },
];

const mockWatchedNFTs: WatchedNFT[] = [
  {
    id: '1',
    projectId: 'ghost-punks',
    tokenId: '1234',
    name: 'Spectral Punk #1234',
    collection: 'Spectral Punks',
    image: reaperDuckImage,
    currentPrice: 8.9,
    lastChecked: '5m ago',
  },
  {
    id: '2',
    projectId: 'zombie-kids',
    tokenId: '5678',
    name: 'Undead Doodle #5678',
    collection: 'Undead Doodles',
    image: golfDuck2Image,
    currentPrice: 3.4,
    lastChecked: '12m ago',
  },
];

const mockActivity: Activity[] = [
  {
    id: '1',
    type: 'purchase',
    item: 'Crypt Dragon #231',
    price: 21.5,
    time: '2 days ago',
  },
  {
    id: '2',
    type: 'listing',
    item: 'Spectral Punk #892',
    price: 9.5,
    time: '3 days ago',
  },
  {
    id: '3',
    type: 'purchase',
    item: 'Deceased Ape #4521',
    price: 14.2,
    time: '7 days ago',
  },
];

type Tab = 'inventory' | 'watchlist' | 'activity';

export function MyPage({ onNavigateToNFT, onNavigateToProject }: MyPageProps) {
  const [activeTab, setActiveTab] = useState<Tab>('inventory');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [watchlistSubTab, setWatchlistSubTab] = useState<'collections' | 'items'>('collections');

  const totalValue = mockOwnedNFTs.reduce((sum, nft) => sum + nft.floorPrice, 0);
  const totalItems = mockOwnedNFTs.length;
  const listedItems = mockOwnedNFTs.filter(nft => nft.listed).length;

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <div className="bg-[#0f0f0f] border-b border-[#1a1a1a]">
        <div className="container mx-auto px-3 md:px-4 py-4 md:py-8">
          <div className="flex items-start gap-3 md:gap-6">
            {/* Avatar */}
            <div className="w-16 h-16 md:w-24 md:h-24 bg-gradient-to-br from-[#00ff88] to-[#00cc6a] rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
              <img src={logoImage} alt="Profile" className="w-full h-full object-cover" />
            </div>

            <div className="flex-1 min-w-0">
              <h1 className="text-xl md:text-3xl mb-1 md:mb-2 truncate" style={{ fontFamily: 'serif' }}>
                aka.bk
              </h1>
              <div className="flex items-center gap-2 text-xs md:text-sm text-gray-400 mb-3 md:mb-4">
                <Wallet className="w-3 h-3 md:w-4 md:h-4 flex-shrink-0" />
                <span className="font-mono truncate">0x1234...5678</span>
              </div>

              {/* Stats Panel */}
              <div className="grid grid-cols-3 gap-3 md:gap-6">
                <div>
                  <div className="text-[10px] md:text-xs text-gray-500 mb-1">Total Value</div>
                  <div className="text-lg md:text-2xl text-[#00ff88]">{totalValue.toFixed(2)}</div>
                  <div className="text-[10px] md:text-xs text-gray-500">${(totalValue * 2000).toFixed(0)}</div>
                </div>

                <div>
                  <div className="text-[10px] md:text-xs text-gray-500 mb-1">Total Items</div>
                  <div className="text-lg md:text-2xl">{totalItems}</div>
                  <div className="text-[10px] md:text-xs text-gray-500">{listedItems} listed</div>
                </div>

                <div>
                  <div className="text-[10px] md:text-xs text-gray-500 mb-1">Collections</div>
                  <div className="text-lg md:text-2xl">
                    {new Set(mockOwnedNFTs.map(nft => nft.collection)).size}
                  </div>
                  <div className="text-[10px] md:text-xs text-gray-500">
                    {mockWatchedCollections.length} watching
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-[#0f0f0f] border-b border-[#1a1a1a]">
        <div className="container mx-auto px-3 md:px-4">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-4 md:px-6 py-3 text-xs md:text-sm transition-colors relative ${
                activeTab === 'inventory'
                  ? 'text-[#00ff88]'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Inventory
              {activeTab === 'inventory' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00ff88]" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('watchlist')}
              className={`px-4 md:px-6 py-3 text-xs md:text-sm transition-colors relative ${
                activeTab === 'watchlist'
                  ? 'text-[#00ff88]'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Watchlist
              {activeTab === 'watchlist' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00ff88]" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('activity')}
              className={`px-4 md:px-6 py-3 text-xs md:text-sm transition-colors relative ${
                activeTab === 'activity'
                  ? 'text-[#00ff88]'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Activity
              {activeTab === 'activity' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00ff88]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-3 md:px-4 py-4 md:py-6">
        {/* Inventory Tab */}
        {activeTab === 'inventory' && (
          <div>
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs md:text-sm text-gray-400">
                {mockOwnedNFTs.length} items
              </div>

              <div className="flex gap-1 bg-[#1a1a1a] rounded-lg p-1 border border-[#2a2a2a]">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded transition-colors ${
                    viewMode === 'grid' ? 'bg-[#2a2a2a]' : 'hover:bg-[#2a2a2a]'
                  }`}
                >
                  <Grid className="w-3 h-3 md:w-4 md:h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded transition-colors ${
                    viewMode === 'list' ? 'bg-[#2a2a2a]' : 'hover:bg-[#2a2a2a]'
                  }`}
                >
                  <List className="w-3 h-3 md:w-4 md:h-4" />
                </button>
              </div>
            </div>

            {/* NFT Grid */}
            <div className={viewMode === 'grid' 
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4'
              : 'space-y-2'
            }>
              {mockOwnedNFTs.map(nft => (
                viewMode === 'grid' ? (
                  <div
                    key={nft.id}
                    onClick={() => onNavigateToNFT(nft.projectId, nft.tokenId)}
                    className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden hover:border-[#00ff88] transition-colors cursor-pointer"
                  >
                    <div className="aspect-square relative">
                      <img
                        src={nft.image}
                        alt={nft.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
                      />
                      {nft.listed && (
                        <div className="absolute top-2 right-2 px-2 py-1 bg-[#00ff88] text-black text-[10px] md:text-xs rounded flex items-center gap-1">
                          <Tag className="w-2 h-2 md:w-3 md:h-3" />
                          <span className="hidden sm:inline">LISTED</span>
                        </div>
                      )}
                    </div>

                    <div className="p-2 md:p-3">
                      <div className="text-[10px] md:text-xs text-gray-500 mb-1 truncate">{nft.collection}</div>
                      <div className="text-xs md:text-sm mb-2 truncate">{nft.name}</div>
                      
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] md:text-xs">
                          <span className="text-gray-500">Floor</span>
                          <span className="text-[#00ff88]">{nft.floorPrice.toFixed(1)}</span>
                        </div>
                        {nft.listed && (
                          <div className="flex items-center justify-between text-[10px] md:text-xs">
                            <span className="text-gray-500">Listed</span>
                            <span>{nft.listedPrice?.toFixed(1)}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[10px] md:text-xs">
                          <span className="text-gray-500">Paid</span>
                          <span>{nft.lastPrice.toFixed(1)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] md:text-xs">
                          <span className="text-gray-500">P&L</span>
                          <span className={nft.floorPrice >= nft.lastPrice ? 'text-green-500' : 'text-red-500'}>
                            {((nft.floorPrice - nft.lastPrice) / nft.lastPrice * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    key={nft.id}
                    onClick={() => onNavigateToNFT(nft.projectId, nft.tokenId)}
                    className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg hover:border-[#00ff88] transition-colors cursor-pointer p-3 md:p-4"
                  >
                    <div className="flex gap-3 md:gap-4">
                      <div className="relative w-16 h-16 md:w-20 md:h-20">
                        <img
                          src={nft.image}
                          alt={nft.name}
                          className="w-full h-full object-cover rounded-lg"
                          onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
                        />
                        {nft.listed && (
                          <div className="absolute top-1 right-1 px-1.5 py-0.5 bg-[#00ff88] text-black text-[8px] md:text-[10px] rounded flex items-center gap-0.5">
                            <Tag className="w-2 h-2" />
                            <span className="hidden sm:inline">LISTED</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] md:text-xs text-gray-500 mb-0.5 truncate">{nft.collection}</div>
                        <div className="text-xs md:text-sm mb-2 truncate">{nft.name}</div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4 text-[10px] md:text-xs">
                          <div>
                            <div className="text-gray-500 mb-0.5">Floor</div>
                            <div className="text-[#00ff88]">{nft.floorPrice.toFixed(1)}</div>
                          </div>
                          {nft.listed && (
                            <div>
                              <div className="text-gray-500 mb-0.5">Listed</div>
                              <div>{nft.listedPrice?.toFixed(1)}</div>
                            </div>
                          )}
                          <div>
                            <div className="text-gray-500 mb-0.5">Paid</div>
                            <div>{nft.lastPrice.toFixed(1)}</div>
                          </div>
                          <div>
                            <div className="text-gray-500 mb-0.5">P&L</div>
                            <div className={nft.floorPrice >= nft.lastPrice ? 'text-green-500' : 'text-red-500'}>
                              {((nft.floorPrice - nft.lastPrice) / nft.lastPrice * 100).toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              ))}
            </div>
          </div>
        )}

        {/* Watchlist Tab */}
        {activeTab === 'watchlist' && (
          <div>
            {/* Sub Tabs */}
            <div className="flex gap-2 md:gap-4 mb-6">
              <button
                onClick={() => setWatchlistSubTab('collections')}
                className={`px-3 md:px-4 py-2 text-xs md:text-sm rounded-lg transition-colors ${
                  watchlistSubTab === 'collections'
                    ? 'bg-[#00ff88] text-black'
                    : 'bg-[#1a1a1a] border border-[#2a2a2a] hover:border-[#00ff88]'
                }`}
              >
                <span className="hidden sm:inline">Favorite Projects</span>
                <span className="sm:hidden">Projects</span>
              </button>
              <button
                onClick={() => setWatchlistSubTab('items')}
                className={`px-3 md:px-4 py-2 text-xs md:text-sm rounded-lg transition-colors ${
                  watchlistSubTab === 'items'
                    ? 'bg-[#00ff88] text-black'
                    : 'bg-[#1a1a1a] border border-[#2a2a2a] hover:border-[#00ff88]'
                }`}
              >
                <span className="hidden sm:inline">Favorite Items</span>
                <span className="sm:hidden">Items</span>
              </button>
            </div>

            {/* Favorite Projects */}
            {watchlistSubTab === 'collections' && (
              <div className="space-y-2">
                {mockWatchedCollections.map(collection => (
                  <div
                    key={collection.id}
                    onClick={() => onNavigateToProject(collection.id)}
                    className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-3 md:p-4 hover:border-[#00ff88] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 md:gap-4">
                      <img
                        src={collection.image}
                        alt={collection.name}
                        className="w-12 h-12 md:w-16 md:h-16 rounded-lg border border-[#2a2a2a] flex-shrink-0"
                        onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm md:text-base truncate">{collection.name}</h3>
                          <Star className="w-3 h-3 md:w-4 md:h-4 text-[#00ff88] fill-[#00ff88] flex-shrink-0" />
                        </div>
                        <div className="text-xs md:text-sm text-gray-400">
                          Floor: <span className="text-[#00ff88]">{collection.floorPrice}</span>
                        </div>
                      </div>

                      <div className={`flex items-center gap-1 md:gap-2 text-xs md:text-sm flex-shrink-0 ${
                        collection.change24h > 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {collection.change24h > 0 ? (
                          <TrendingUp className="w-3 h-3 md:w-4 md:h-4" />
                        ) : (
                          <TrendingUp className="w-3 h-3 md:w-4 md:h-4 rotate-180" />
                        )}
                        <span className="hidden sm:inline">{Math.abs(collection.change24h)}% (24h)</span>
                        <span className="sm:hidden">{Math.abs(collection.change24h)}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Favorite Items */}
            {watchlistSubTab === 'items' && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
                {mockWatchedNFTs.map(nft => (
                  <div
                    key={nft.id}
                    onClick={() => onNavigateToNFT(nft.projectId, nft.tokenId)}
                    className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden hover:border-[#00ff88] transition-colors cursor-pointer"
                  >
                    <div className="aspect-square relative">
                      <img
                        src={nft.image}
                        alt={nft.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
                      />
                      <div className="absolute top-2 right-2">
                        <Star className="w-4 h-4 md:w-5 md:h-5 text-[#00ff88] fill-[#00ff88]" />
                      </div>
                    </div>

                    <div className="p-2 md:p-3">
                      <div className="text-[10px] md:text-xs text-gray-500 mb-1 truncate">{nft.collection}</div>
                      <div className="text-xs md:text-sm mb-2 truncate">{nft.name}</div>
                      
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] md:text-xs">
                          <span className="text-gray-500">Price</span>
                          <span className="text-[#00ff88]">{nft.currentPrice.toFixed(1)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] md:text-xs text-gray-500">
                          <Clock className="w-2 h-2 md:w-3 md:h-3" />
                          <span>{nft.lastChecked}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg">
            <div className="px-3 md:px-6 py-3 md:py-4 border-b border-[#1a1a1a]">
              <h3 className="text-xs md:text-sm">Recent Activity</h3>
            </div>

            <div className="divide-y divide-[#1a1a1a]">
              {mockActivity.map(activity => (
                <div key={activity.id} className="px-3 md:px-6 py-3 md:py-4 hover:bg-[#1a1a1a] transition-colors">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 md:gap-4 flex-1 min-w-0">
                      <div className={`px-2 md:px-3 py-1 rounded text-[10px] md:text-xs flex-shrink-0 ${
                        activity.type === 'purchase' 
                          ? 'bg-green-500/20 text-green-400'
                          : activity.type === 'sale'
                          ? 'bg-red-500/20 text-red-400'
                          : activity.type === 'listing'
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-purple-500/20 text-purple-400'
                      }`}>
                        {activity.type.toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs md:text-sm truncate">{activity.item}</div>
                        <div className="text-[10px] md:text-xs text-gray-500">{activity.time}</div>
                      </div>
                    </div>

                    <div className="text-[#00ff88] text-xs md:text-sm flex-shrink-0">
                      {activity.price.toFixed(1)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}