import { Search, ChevronDown, Wallet, Menu, BookOpen, Grid, X, Send, Github, Mail, Copy, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import logoImage from '/imports/logo.png';
import buyMeCoffeeImage from '/imports/buy-me-coffee.png';

type Page = 'graveyard' | 'project' | 'nft-detail' | 'mausoleum' | 'wiki-main' | 'wiki' | 'collections';

interface LayoutProps {
  children: React.ReactNode;
  currentPage: Page;
  onNavigate: (page: Page) => void;
  selectedChain: string;
  onChainChange: (chain: string) => void;
}

const chains = [
  { id: 'kaia', name: 'Kaia Tomb', color: '#00ff88' },
  { id: 'terra', name: 'Terra Tomb', color: '#5493f7' },
];

export function Layout({ children, currentPage, onNavigate, selectedChain, onChainChange }: LayoutProps) {
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [showChainDropdown, setShowChainDropdown] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const currentChain = chains.find(c => c.id === selectedChain) || chains[0];

  const handleWalletClick = () => {
    if (!walletConnected) {
      // Connect wallet - simulate connection
      setWalletConnected(true);
      setWalletAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb');
    } else {
      // Navigate to my page
      onNavigate('mausoleum');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100">
      {/* Global Header - The Gate */}
      <header className="sticky top-0 z-50 bg-[#0f0f0f] border-b border-[#1a1a1a] backdrop-blur-sm bg-opacity-95">
        <div className="container mx-auto px-3 md:px-4 py-3">
          <div className="flex items-center gap-2 md:gap-6">
            {/* Logo */}
            <button 
              onClick={() => onNavigate('graveyard')}
              className="flex items-center gap-2 md:gap-3 hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-[#00ff88] to-[#00cc6a] rounded-full flex items-center justify-center overflow-hidden">
                <img src={logoImage} alt="HODL.wiki Logo" className="w-full h-full object-cover" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg md:text-xl tracking-wider leading-none font-bold" style={{ fontFamily: 'serif' }}>
                  HODL.wiki
                </h1>
                <p className="text-[10px] text-gray-500 leading-none mt-0.5 text-left">
                  The Web3 Graveyard
                </p>
              </div>
            </button>

            {/* Global Search Bar - Hidden on mobile */}
            <div className="hidden md:flex flex-1">
              <div className="relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search for souls, graves, or contracts..."
                  className="w-full pl-12 pr-4 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg focus:outline-none focus:border-[#00ff88] transition-colors text-sm"
                />
              </div>
            </div>

            {/* Spacer for mobile - pushes buttons to the right */}
            <div className="flex-1 md:hidden" />

            {/* Chain Selector - Realm Switcher */}
            <div className="relative">
              <button
                onClick={() => setShowChainDropdown(!showChainDropdown)}
                className="flex items-center gap-1 md:gap-2 px-2 md:px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] transition-colors"
              >
                <div 
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: currentChain.color }}
                />
                <span className="text-xs md:text-sm hidden sm:inline">{currentChain.name}</span>
                <span className="text-xs md:text-sm sm:hidden">{currentChain.id.toUpperCase()}</span>
                <ChevronDown className="w-3 h-3 md:w-4 md:h-4 text-gray-400" />
              </button>

              {showChainDropdown && (
                <div className="absolute top-full right-0 mt-2 w-44 md:w-48 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden shadow-xl z-50">
                  {chains.map((chain) => (
                    <button
                      key={chain.id}
                      onClick={() => {
                        onChainChange(chain.id);
                        setShowChainDropdown(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#2a2a2a] transition-colors"
                    >
                      <div 
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: chain.color }}
                      />
                      <span className="text-sm">{chain.name}</span>
                      {chain.id === selectedChain && (
                        <span className="ml-auto text-[#00ff88]">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Wallet Connect */}
            <button
              onClick={handleWalletClick}
              className={`flex items-center gap-1 md:gap-2 px-3 md:px-5 py-2 md:py-2.5 rounded-lg transition-colors ${
                walletConnected 
                  ? 'bg-[#1a1a1a] border border-[#2a2a2a] text-gray-100 hover:border-[#00ff88]' 
                  : 'bg-[#00ff88] text-black hover:bg-[#00cc6a]'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span className="text-xs md:text-sm font-mono">
                {walletConnected 
                  ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-3)}` 
                  : 'Connect'
                }
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-120px)]">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-[#0f0f0f] border-t border-[#1a1a1a] py-8 md:py-12">
        <div className="container mx-auto px-3 md:px-4">
          
          {/* Main Footer Content - Right Aligned */}
          <div className="max-w-4xl ml-auto text-right">
            {/* Logo and Tagline */}
            <div className="mb-6 md:mb-8">
              <div className="flex items-center justify-end gap-3 mb-2">
                <h3 className="text-lg md:text-xl tracking-wider" style={{ fontFamily: 'serif' }}>
                  HODL.wiki
                </h3>
                <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-[#00ff88] to-[#00cc6a] rounded-full flex items-center justify-center overflow-hidden">
                  <img src={logoImage} alt="HODL.wiki Logo" className="w-full h-full object-cover" />
                </div>
              </div>
              <p className="text-xs md:text-sm text-gray-500">
                The Web3 Graveyard - Where Diamond Hands Meet Their Final Rest
              </p>
            </div>

            {/* Contact & Social Section */}
            <div className="flex flex-col gap-4 md:gap-6 mb-6 md:mb-8 items-end">
              {/* Wallet Address */}
              <div className="bg-[#1a1a1a] rounded-lg p-4 w-full md:w-auto md:min-w-[400px]">
                <div className="flex items-center justify-end gap-2 mb-2">
                  <span className="text-xs md:text-sm text-gray-400">Donation Address</span>
                  <Wallet className="w-4 h-4 text-[#00ff88]" />
                </div>
                <div className="flex items-center justify-end gap-2 bg-[#0f0f0f] rounded px-3 py-2">
                  <code className="text-[10px] md:text-xs text-[#00ff88] font-mono">
                    0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
                  </code>
                  <button className="hover:text-[#00ff88] transition-colors flex-shrink-0">
                    <Copy className="w-3 h-3 md:w-4 md:h-4 text-gray-400 hover:text-[#00ff88]" />
                  </button>
                </div>
              </div>

              {/* Email Address */}
              <div className="bg-[#1a1a1a] rounded-lg p-4 w-full md:w-auto md:min-w-[400px]">
                <div className="flex items-center justify-end gap-2 mb-2">
                  <span className="text-xs md:text-sm text-gray-400">Contact Email</span>
                  <Mail className="w-4 h-4 text-[#00ff88]" />
                </div>
                <div className="flex items-center justify-end gap-2 bg-[#0f0f0f] rounded px-3 py-2">
                  <code className="text-[10px] md:text-xs text-[#00ff88]">
                    contact@hodl.wiki
                  </code>
                  <button className="hover:text-[#00ff88] transition-colors flex-shrink-0">
                    <Copy className="w-3 h-3 md:w-4 md:h-4 text-gray-400 hover:text-[#00ff88]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-3 md:gap-4 mb-6 md:mb-8">
              {/* Buy Me a Coffee Button */}
              <a 
                href="https://buymeacoffee.com/mtfbwy" 
                target="_blank" 
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <img src={buyMeCoffeeImage} alt="Buy me a coffee" className="h-10 md:h-12 rounded-lg" />
              </a>

              {/* SNS Icon Buttons */}
              <button 
                className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-[#1a1a1a] rounded-lg hover:bg-[#00ff88] hover:text-black transition-colors"
                aria-label="X (Twitter)"
              >
                <X className="w-5 h-5 md:w-6 md:h-6" />
              </button>

              <button 
                className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-[#1a1a1a] rounded-lg hover:bg-[#00ff88] hover:text-black transition-colors"
                aria-label="Telegram"
              >
                <Send className="w-5 h-5 md:w-6 md:h-6" />
              </button>

              <button 
                className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-[#1a1a1a] rounded-lg hover:bg-[#00ff88] hover:text-black transition-colors"
                aria-label="Discord"
              >
                <MessageCircle className="w-5 h-5 md:w-6 md:h-6" />
              </button>

              <button 
                className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-[#1a1a1a] rounded-lg hover:bg-[#00ff88] hover:text-black transition-colors"
                aria-label="GitHub"
              >
                <Github className="w-5 h-5 md:w-6 md:h-6" />
              </button>
            </div>

            {/* Bottom Copyright & Links */}
            <div className="text-xs md:text-sm text-gray-500 border-t border-[#1a1a1a] pt-6">
              <div className="flex flex-wrap items-center justify-end gap-3 md:gap-6 mb-2">
                <span>(c) 2025 HODL.wiki</span>
                <span className="text-gray-700">|</span>
                <a href="#" className="hover:text-[#00ff88] transition-colors">Terms</a>
                <span className="text-gray-700">|</span>
                <a href="#" className="hover:text-[#00ff88] transition-colors">Privacy</a>
                <span className="text-gray-700">|</span>
                <a href="#" className="hover:text-[#00ff88] transition-colors">Docs</a>
              </div>
              <p className="text-[10px] md:text-xs text-gray-600 mt-2">
                "I remember the shit that is fading away."
              </p>
            </div>
          </div>

        </div>
      </footer>
    </div>
  );
}