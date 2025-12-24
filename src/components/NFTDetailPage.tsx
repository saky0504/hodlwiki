import { ArrowLeft, TrendingUp, ExternalLink, Copy, Clock, User } from 'lucide-react';
import { useState, useEffect } from 'react';
import { fetchContractData, fetchNFTMetadata, fetchNFTOwner, fetchNFTTransactionHistory, type Transaction } from '../utils/contractUtils';
import logoImage from '../../imports/logo.png';
import reaperDuckImage from '../../imports/reaper-duck.png';
import { createCopyHandler } from '../utils/copyToClipboard';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';
import { NFTImage } from './common/NFTImage';
import { getIPFSImageUrl } from '../utils/ipfsCDN';

interface NFTDetailPageProps {
  projectId: string;
  tokenId: string;
  blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora';
  onNavigateToProject: (projectId: string) => void;
}

interface NFTData {
  name: string;
  collection: string;
  image: string;
  description?: string;
  currentPrice: number;
  lastSale: number;
  topBid: number;
  owner: string;
  tokenId: string;
  contractAddress: string;
  tokenStandard: string;
  blockchain: string;
  traits: { category: string; value: string; rarity: number }[];
}

const getInitialNFTData = (blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora'): NFTData => ({
  name: 'Loading...',
  collection: 'Loading...',
  image: DEFAULT_FALLBACK,
  currentPrice: 0,
  lastSale: 0,
  topBid: 0,
  owner: 'Loading...',
  tokenId: '',
  contractAddress: '',
  tokenStandard: 'Loading...', // 하드코딩 제거, 실제 타입 감지 후 표시
  blockchain: blockchain ? blockchain.charAt(0).toUpperCase() + blockchain.slice(1) : 'Loading...',
  traits: [],
});

export function NFTDetailPage({ projectId, tokenId, blockchain: propBlockchain, onNavigateToProject }: NFTDetailPageProps) {
  const [offerAmount, setOfferAmount] = useState('');
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [nftData, setNftData] = useState<NFTData>(getInitialNFTData(propBlockchain));
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadNFTData = async () => {
      setLoading(true);
      try {
        // Determine blockchain: use prop, or check projectConfig, Supabase, or infer
        let blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = propBlockchain || 'ethereum';
        
        // If not provided, check projectConfig first, then Supabase, then infer
        if (!propBlockchain) {
          try {
            // 1. Check projectConfig first (most reliable)
            const { collectionsConfig } = await import('../config/projectConfig');
            const configItem = collectionsConfig.find(
              (c) => c.id.toLowerCase() === projectId.toLowerCase()
            );
            
            if (configItem?.blockchain) {
              blockchain = configItem.blockchain;
            } else {
              // Supabase collections 테이블 조회 제거 - 404 에러 방지
              // blockchain은 inferBlockchain으로 결정
              // 3. Fallback: infer from address (least reliable)
              const { inferBlockchain } = await import('../utils/commonResources');
              blockchain = inferBlockchain(projectId);
            }
          } catch {
            // Error fallback: try projectConfig directly
            try {
              const { collectionsConfig } = await import('../config/projectConfig');
              const configItem = collectionsConfig.find(
                (c) => c.id.toLowerCase() === projectId.toLowerCase()
              );
              if (configItem?.blockchain) {
                blockchain = configItem.blockchain;
              } else {
                const { inferBlockchain } = await import('../utils/commonResources');
                blockchain = inferBlockchain(projectId);
              }
            } catch {
              const { inferBlockchain } = await import('../utils/commonResources');
              blockchain = inferBlockchain(projectId);
            }
          }
        }

        // Fetch NFT Metadata, Contract Data, and Owner in parallel for faster loading
        const [metadata, contractData, ownerAddress] = await Promise.all([
          fetchNFTMetadata(projectId, tokenId, blockchain),
          fetchContractData(projectId, blockchain),
          fetchNFTOwner(projectId, tokenId, blockchain).catch(() => null),
        ]);

        // Load image in parallel with other operations, but don't block rendering
        let imageUrl = DEFAULT_FALLBACK;
        if (metadata && metadata.image) {
          // IPFS CDN 사용 (캐싱 활성화, 타임아웃 단축)
          getIPFSImageUrl(metadata.image, {
            timeout: 3000, // 3초로 단축
            useCache: true,
          }).then((workingUrl) => {
          if (workingUrl) {
              setNftData(prev => ({ ...prev, image: workingUrl }));
          }
          }).catch(() => {
            // 이미지 로딩 실패는 무시 (기본 이미지 사용)
          });
          // 기본값으로 IPFS URL 직접 사용 (CDN 변환은 백그라운드에서)
          imageUrl = metadata.image.startsWith('ipfs://') 
            ? metadata.image.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/')
            : metadata.image;
        }

        // Process traits
        const traits: { category: string; value: string; rarity: number }[] = [];
        if (metadata && metadata.attributes) {
          metadata.attributes.forEach((attr: any) => {
            if (attr.trait_type && attr.value) {
              traits.push({
                category: attr.trait_type,
                value: String(attr.value),
                rarity: Math.random() * 20 // Mock rarity for now as it requires collection-wide analysis
              });
            }
          });
        }

        // Get collection name: 온체인 데이터(contractData.name) 우선, projectConfig는 fallback
        // 온체인 데이터가 가장 정확하므로 우선 사용
        const { collectionsConfig } = await import('../config/projectConfig');
        const configItem = collectionsConfig.find(
          (c) => c.id.toLowerCase() === projectId.toLowerCase()
        );
        const collectionName = contractData.name || configItem?.name || 'Unknown Collection';

        // Determine token standard from contract data (KIP 표준 지원)
        let tokenStandard = blockchain === 'kaia' ? 'KIP-721' : 'ERC-721'; // 기본값
        if (contractData.contractType === 'ERC1155') {
          tokenStandard = blockchain === 'kaia' ? 'KIP-37' : 'ERC-1155';
        } else if (contractData.contractType === 'ERC721') {
          tokenStandard = blockchain === 'kaia' ? 'KIP-721' : 'ERC-721';
        } else if (!contractData.contractType || contractData.contractType === 'unknown') {
          // contractType이 없거나 unknown이면 다시 fetchContractData 호출
          try {
            const refreshedContractData = await fetchContractData(projectId, blockchain);
            if (refreshedContractData.contractType === 'ERC1155') {
              tokenStandard = blockchain === 'kaia' ? 'KIP-37' : 'ERC-1155';
            } else if (refreshedContractData.contractType === 'ERC721') {
              tokenStandard = blockchain === 'kaia' ? 'KIP-721' : 'ERC-721';
            }
          } catch {
            // 감지 실패 시 기본값 유지
            tokenStandard = blockchain === 'kaia' ? 'KIP-721' : 'ERC-721';
          }
        }

        setNftData({
          name: metadata?.name || `${collectionName} #${tokenId}`,
          collection: collectionName,
          image: imageUrl,
          description: metadata?.description,
          currentPrice: 0, // Would need marketplace API
          lastSale: 0, // Would need marketplace API
          topBid: 0, // Would need marketplace API
          owner: ownerAddress || 'Unknown',
          tokenId: tokenId,
          contractAddress: projectId,
          tokenStandard: tokenStandard,
          blockchain: blockchain,
          traits: traits,
        });

        // Fetch transaction history (don't block initial render)
        fetchNFTTransactionHistory(projectId, tokenId, blockchain)
          .then(setTransactions)
          .catch(() => {
            // Transaction history 실패는 무시
            setTransactions([]);
          });

      } catch (error) {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.error('Failed to load NFT data', error);
        }
      } finally {
        setLoading(false);
      }
    };

    if (projectId && tokenId) {
      loadNFTData();
    }
  }, [projectId, tokenId]);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Back Navigation */}
      <div className="bg-[#0f0f0f] border-b border-[#1a1a1a]">
        <div className="container mx-auto px-3 md:px-4 py-3">
          <button
            onClick={() => onNavigateToProject(projectId)}
            className="flex items-center gap-2 text-gray-400 hover:text-[#00ff88] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-xs md:text-sm">Back to Collection</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-3 md:px-4 py-4 md:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8">
          {/* Left Side - The Body (Image Display) */}
          <div>
            <div className="lg:sticky lg:top-24">
              {/* Autopsy Table Frame */}
              <div className="bg-[#0f0f0f] border-2 border-[#1a1a1a] rounded-lg overflow-hidden">
                <div className="aspect-square relative bg-[#1a1a1a]">
                  {/* NFT Image - Full Container */}
                  <NFTImage
                    src={nftData.image}
                    alt={nftData.name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />

                  {/* Metal Table Effect Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/5 to-transparent pointer-events-none" />
                </div>

                {/* Examination Details */}
                <div className="p-3 md:p-4 bg-[#1a1a1a] border-t border-[#2a2a2a]">
                  <div className="grid grid-cols-2 gap-3 md:gap-4 text-xs">
                    <div>
                      <div className="text-gray-500 mb-1 text-[10px] md:text-xs">Contract Address</div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] md:text-xs truncate">{nftData.contractAddress}</span>
                        <button
                          onClick={createCopyHandler(nftData.contractAddress || projectId)}
                          className="text-gray-400 hover:text-[#00ff88] transition-colors flex-shrink-0"
                          title="Copy contract address"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 mb-1 text-[10px] md:text-xs">Token ID</div>
                      <div className="font-mono text-[10px] md:text-xs">{nftData.tokenId}</div>
                    </div>
                    <div>
                      <div className="text-gray-500 mb-1 text-[10px] md:text-xs">Token Standard</div>
                      <div className="text-[10px] md:text-xs">{nftData.tokenStandard}</div>
                    </div>
                    <div>
                      <div className="text-gray-500 mb-1 text-[10px] md:text-xs">Blockchain</div>
                      <div className="text-[10px] md:text-xs">{nftData.blockchain}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - The Report */}
          <div className="space-y-4 md:space-y-6">
            {/* Header */}
            <div>
              <button
                onClick={() => onNavigateToProject(projectId)}
                className="text-xs md:text-sm text-gray-400 mb-2 hover:text-[#00ff88] transition-colors cursor-pointer"
              >
                {nftData.collection}
              </button>
              <h1 className="text-2xl md:text-4xl mb-3 md:mb-4" style={{ fontFamily: 'serif' }}>
                {nftData.name}
              </h1>

              {/* Description */}
              {nftData.description && (
                <p className="text-sm md:text-base text-gray-400 mb-3 md:mb-4">
                  {nftData.description}
                </p>
              )}

              <div className="flex items-center gap-4 text-xs md:text-sm text-gray-400">
                <div className="flex items-center gap-2">
                  <User className="w-3 h-3 md:w-4 md:h-4" />
                  <span className="hidden sm:inline">Owned by</span>
                  <span className="text-[#00ff88] font-mono text-xs md:text-sm truncate max-w-[120px] sm:max-w-none">
                    {nftData.owner && nftData.owner !== 'Unknown' ? nftData.owner : 'Unknown'}
                  </span>
                </div>
              </div>
            </div>

            {/* Price Action Panel */}
            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-4 md:p-6">
              <div className="grid grid-cols-3 gap-3 md:gap-6 mb-4 md:mb-6">
                <div>
                  <div className="text-[10px] md:text-xs text-gray-500 mb-1">Current Price</div>
                  <div className="text-lg md:text-2xl text-[#00ff88]">{nftData.currentPrice}</div>
                  <div className="text-[10px] md:text-xs text-gray-500">${(nftData.currentPrice * 2000).toFixed(0)}</div>
                </div>

                <div>
                  <div className="text-[10px] md:text-xs text-gray-500 mb-1">Last Sale</div>
                  <div className="text-lg md:text-2xl">{nftData.lastSale}</div>
                  <div className="text-[10px] md:text-xs text-gray-500">${(nftData.lastSale * 2000).toFixed(0)}</div>
                </div>

                <div>
                  <div className="text-[10px] md:text-xs text-gray-500 mb-1">Top Bid</div>
                  <div className="text-lg md:text-2xl">{nftData.topBid}</div>
                  <div className="text-[10px] md:text-xs text-gray-500">${(nftData.topBid * 2000).toFixed(0)}</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 md:gap-3">
                <button className="flex-1 py-3 md:py-4 bg-[#00ff88] text-black rounded-lg hover:bg-[#00cc6a] transition-colors text-sm md:text-base">
                  <TrendingUp className="w-4 h-4 md:w-5 md:h-5 inline mr-1 md:mr-2" />
                  <span className="hidden sm:inline">Buy Now</span>
                  <span className="sm:hidden">Buy</span>
                </button>
                <button
                  onClick={() => setShowOfferModal(true)}
                  className="flex-1 py-3 md:py-4 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] transition-colors text-sm md:text-base"
                >
                  <span className="hidden sm:inline">Make Offer</span>
                  <span className="sm:hidden">Offer</span>
                </button>
              </div>
            </div>

            {/* Traits - DNA Analysis */}
            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg">
              <div className="px-4 md:px-6 py-3 md:py-4 border-b border-[#1a1a1a]">
                <h3 className="text-xs md:text-sm">Attributes</h3>
              </div>

              <div className="p-3 md:p-6">
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  {nftData.traits.map((trait, index) => (
                    <div
                      key={index}
                      className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3 md:p-4 hover:border-[#00ff88] transition-colors"
                    >
                      <div className="text-[10px] md:text-xs text-gray-500 mb-1">{trait.category}</div>
                      <div className="text-xs md:text-sm mb-2 truncate">{trait.value}</div>
                      <div className="flex items-center justify-between text-[10px] md:text-xs">
                        <span className="text-gray-500">Rarity</span>
                        <span className="text-[#00ff88]">{trait.rarity.toFixed(1)}%</span>
                      </div>
                      <div className="mt-2 h-1 bg-[#2a2a2a] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#00ff88]"
                          style={{ width: `${100 - trait.rarity}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Chain of Custody (Transaction History) */}
            <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg">
              <div className="px-4 md:px-6 py-3 md:py-4 border-b border-[#1a1a1a]">
                <h3 className="text-xs md:text-sm">Transaction History</h3>
              </div>

              <div className="divide-y divide-[#1a1a1a]">
                {transactions.map((tx, index) => (
                  <div key={index} className="px-3 md:px-6 py-3 md:py-4 hover:bg-[#1a1a1a] transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`px-2 py-1 rounded text-[10px] md:text-xs ${tx.type === 'sale'
                          ? 'bg-[#00ff88]/20 text-[#00ff88]'
                          : tx.type === 'transfer'
                            ? 'bg-blue-500/20 text-blue-400'
                            : 'bg-purple-500/20 text-purple-400'
                          }`}>
                          {tx.type.toUpperCase()}
                        </div>
                        {tx.price !== undefined && (
                          <span className="text-[#00ff88] text-xs md:text-sm">{tx.price}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 md:gap-2 text-[10px] md:text-xs text-gray-500">
                        <Clock className="w-3 h-3" />
                        <span className="hidden sm:inline">{tx.time}</span>
                        <span className="sm:hidden">{tx.time.split(' ')[0]}d</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 md:gap-2 text-[10px] md:text-xs text-gray-400 mb-2 overflow-x-auto">
                      <span className="hidden sm:inline">From</span>
                      <span className="font-mono">{tx.from}</span>
                      <span>→</span>
                      <span className="hidden sm:inline">To</span>
                      <span className="font-mono">{tx.to}</span>
                    </div>

                    <a
                      href={(() => {
                        if (!tx.txHash || tx.txHash === '') return '#';
                        const blockchain = nftData.blockchain?.toLowerCase() || 'ethereum';

                        if (blockchain === 'kaia') {
                          return `https://kaiascan.io/tx/${tx.txHash}`;
                        } else if (blockchain === 'zora') {
                          return `https://explore.zora.energy/tx/${tx.txHash}`;
                        } else if (blockchain === 'ethereum' || blockchain === 'eth') {
                          return `https://etherscan.io/tx/${tx.txHash}`;
                        } else if (blockchain === 'terra') {
                          return `https://finder.terra.money/mainnet/tx/${tx.txHash}`;
                        }
                        // Default to Ethereum
                        return `https://etherscan.io/tx/${tx.txHash}`;
                      })()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[10px] md:text-xs text-gray-500 hover:text-[#00ff88] transition-colors"
                    >
                      <span className="font-mono truncate">{tx.txHash}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Make Offer Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg max-w-md w-full p-4 md:p-6">
            <h3 className="text-lg md:text-xl mb-4">Make an Offer</h3>

            <div className="mb-4">
              <label className="text-xs md:text-sm text-gray-400 mb-2 block">Offer Amount (Ξ)</label>
              <input
                type="number"
                value={offerAmount}
                onChange={(e) => setOfferAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 md:px-4 py-2 md:py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg focus:outline-none focus:border-[#00ff88] transition-colors text-sm md:text-base"
              />
              <div className="text-xs text-gray-500 mt-1">
                Floor: {nftData.currentPrice} Ξ
              </div>
            </div>

            <div className="flex gap-2 md:gap-3">
              <button
                onClick={() => setShowOfferModal(false)}
                className="flex-1 py-2 md:py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:border-[#00ff88] transition-colors text-xs md:text-sm"
              >
                Cancel
              </button>
              <button className="flex-1 py-2 md:py-3 bg-[#00ff88] text-black rounded-lg hover:bg-[#00cc6a] transition-colors text-xs md:text-sm">
                Submit Offer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}