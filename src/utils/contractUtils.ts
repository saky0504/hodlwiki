import { ethers, type EventLog } from 'ethers';
import { getIPFSImageUrl } from './ipfsCDN';
import { getIPFSImageUrl } from './ipfsCDN';

// ERC-721 ABI (minimal interface for name, symbol, totalSupply, tokenURI)
const ERC721_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function totalSupply() view returns (uint256)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function ownerOf(uint256 tokenId) view returns (address)',
];

// Public Ethereum RPC endpoint (no API key needed)
const ETH_RPC_URL = 'https://eth.llamarpc.com';

// Public Kaia mainnet RPC endpoint (no API key needed)
const KAIA_RPC_URL = 'https://public-en.node.kaia.io';

// Public Zora mainnet RPC endpoint (no API key needed)
const ZORA_RPC_URL = 'https://rpc.zora.energy';

// Multiple IPFS gateways (try in order - fastest first)
// Priority: Pinata > Cloudflare > 4EVERLAND > dweb.link > ipfs.io
const IPFS_GATEWAYS = [
  'https://gateway.pinata.cloud/ipfs/',  // 1. Pinata (가장 안정적, Kaia NFT 주로 사용)
  'https://cloudflare-ipfs.com/ipfs/',   // 2. Cloudflare (빠름)
  'https://4everland.io/ipfs/',          // 3. 4EVERLAND (Web3 전용, 빠름)
  'https://dweb.link/ipfs/',             // 4. dweb.link (IPFS 공식)
  'https://ipfs.io/ipfs/',               // 5. ipfs.io (공용, 느림, 마지막 fallback)
];

// NFT Metadata interface
export interface NFTMetadata {
  name: string;
  image: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
    display_type?: string;
  }>;
  properties?: Record<string, any>;
  description?: string;
}

// Resolve IPFS URL to HTTP gateway URL (fast gateway first)
export function resolveIPFS(url: string): string {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  
  // Extract IPFS hash from ipfs://Qm... format
  const ipfsHash = url.replace('ipfs://', '').replace(/^ipfs\//, '');
  if (!ipfsHash) return url;
  
  // Use fastest gateway (Pinata) as default
  return `https://gateway.pinata.cloud/ipfs/${ipfsHash}`;
}

// Extract IPFS hash from various URL formats
function extractIPFSHash(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  
  // Remove query parameters and fragments
  const cleanUrl = url.split('?')[0].split('#')[0];
  
  // ipfs://Qm... or ipfs://ipfs/Qm... or ipfs://bafy...
  if (cleanUrl.startsWith('ipfs://')) {
    const hash = cleanUrl.replace('ipfs://', '').replace(/^ipfs\//, '');
    if (hash && hash.length > 0) {
      return hash;
    }
  }
  
  // ipfs/Qm... or ipfs/bafy...
  if (cleanUrl.startsWith('ipfs/')) {
    const hash = cleanUrl.replace(/^ipfs\//, '');
    if (hash && hash.length > 0) {
      return hash;
    }
  }
  
  // HTTP/HTTPS URL with IPFS hash (e.g., https://ipfs.io/ipfs/Qm..., https://gateway.pinata.cloud/ipfs/bafy...)
  // Match /ipfs/ or /ipns/ followed by hash (CIDv0: Qm..., CIDv1: bafy..., etc.)
  const httpMatch = cleanUrl.match(/\/(?:ipfs|ipns)\/([Qm][a-zA-Z0-9]{44}|b[a-z2-7]{56,}|b[a-z2-7]{40,}|[a-zA-Z0-9]{39,})/);
  if (httpMatch && httpMatch[1]) {
    return httpMatch[1];
  }
  
  // Already just the hash
  // CIDv0: Qm + 44 base58 characters = 46 chars
  // CIDv1: bafy + 52 base58 characters = 56+ chars, or shorter variants
  const cidv0Pattern = /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/;
  const cidv1Pattern = /^b[a-z2-7]{56,}$|^b[a-z2-7]{40,}$/;
  
  if (cidv0Pattern.test(cleanUrl) || cidv1Pattern.test(cleanUrl)) {
    return cleanUrl;
  }
  
  // Try to match any IPFS-like hash (fallback)
  const genericHashPattern = /^([Qmb][a-zA-Z0-9]{39,})$/;
  const match = cleanUrl.match(genericHashPattern);
  if (match && match[1]) {
    return match[1];
  }
  
  return null;
}

// Fetch data from IPFS using multiple gateways
async function fetchFromIPFSGateways(hash: string, isImage: boolean = false): Promise<any | null> {
  if (!hash || typeof hash !== 'string' || hash.trim() === '') {
    return null;
  }
  
  // Try gateways sequentially with proper error handling
  for (const gateway of IPFS_GATEWAYS) {
    try {
      const url = `${gateway}${hash}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds (increased)
      
      const response = await fetch(url, {
        signal: controller.signal,
        headers: isImage 
          ? { 'Accept': 'image/*' }
          : { 'Accept': 'application/json' },
        mode: 'cors',
        credentials: 'omit',
        cache: 'default',
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        if (isImage) {
          const blob = await response.blob();
          if (blob && blob.type && blob.type.startsWith('image/')) {
            return { url, blob };
          }
        } else {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json') || contentType.includes('text/plain')) {
            const data = await response.json();
            if (data && typeof data === 'object') {
              return data;
            }
          }
        }
      }
    } catch (e: any) {
      // Silently continue to next gateway
      // AbortError, network errors, etc. are expected
      continue;
    }
  }
  
  return null;
}

// Fetch image from IPFS using multiple gateways and verify it loads
// 새로운 IPFS CDN 시스템 사용 (캐싱 포함) - 한번 받은 이미지는 캐시에서 재사용
export async function fetchImageFromIPFSGateways(imageUrl: string): Promise<string | null> {
  // 새로운 IPFS CDN 시스템 사용 (캐싱 활성화)
  // 한번 받은 이미지는 1시간 동안 캐시에서 즉시 반환됩니다
  return getIPFSImageUrl(imageUrl, {
    timeout: 8000,
    useCache: true, // 캐싱 활성화 - 한번 받은 이미지는 캐시에서 사용
  });
}

// Fetch NFT metadata from tokenURI (Ethereum or Kaia)
export async function fetchNFTMetadata(contractAddress: string, tokenId: string, blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'): Promise<NFTMetadata | null> {
  try {
    let rpcUrl = ETH_RPC_URL;
    if (blockchain === 'kaia') {
      rpcUrl = KAIA_RPC_URL;
    } else if (blockchain === 'terra') {
      // Terra Classic mainnet RPC (placeholder - adjust as needed)
      rpcUrl = 'https://terra-classic-lcd.publicnode.com';
    } else if (blockchain === 'zora') {
      rpcUrl = ZORA_RPC_URL;
    }
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);
    
    // Get tokenURI from contract
    let tokenURI: string;
    try {
      tokenURI = await contract.tokenURI(tokenId);
      
      // Check if tokenURI is empty or invalid
      if (!tokenURI || tokenURI.trim() === '' || tokenURI === 'null' || tokenURI === 'undefined') {
        return null;
      }
    } catch (e: any) {
      // Token doesn't exist or revert - this is expected for some token IDs
      // Return null to try next token ID
      return null;
    }
    
    // Handle IPFS URLs - use multiple gateways
    const ipfsHash = extractIPFSHash(tokenURI);
    let metadata: any = null;
    
    if (ipfsHash) {
      // Try fetching metadata from IPFS using multiple gateways
      metadata = await fetchFromIPFSGateways(ipfsHash, false);
      if (metadata && typeof metadata === 'object') {
        // Process image URL in metadata if it's IPFS - use fetchImageFromIPFSGateways to try multiple gateways
        if (metadata.image && typeof metadata.image === 'string') {
          const workingImageUrl = await fetchImageFromIPFSGateways(metadata.image);
          if (workingImageUrl) {
            metadata.image = workingImageUrl;
          } else {
            // If all gateways failed, try to extract hash and use first gateway as fallback
            const imageHash = extractIPFSHash(metadata.image);
            if (imageHash) {
              metadata.image = `${IPFS_GATEWAYS[0]}${imageHash}`;
            }
            // If image is already HTTP/HTTPS, keep it as is
          }
        }
        return metadata as NFTMetadata;
      }
      // If IPFS fetch failed, return null
      return null;
    }
    
    // Handle data URIs
    if (tokenURI.startsWith('data:application/json')) {
      try {
        const base64Data = tokenURI.split(',')[1];
        const jsonData = JSON.parse(atob(base64Data));
        return jsonData as NFTMetadata;
      } catch (e) {
        // Silently handle parse errors
        return null;
      }
    }
    
    // Fetch metadata from HTTP/HTTPS URL
    if (tokenURI.startsWith('http://') || tokenURI.startsWith('https://')) {
      // Skip known CORS-restricted domains to avoid console spam
      const corsRestrictedDomains = [
        'data.metatoydragonz.io',
        'metatoydragonz.io',
        // Add other known problematic domains here
      ];
      
      const urlObj = new URL(tokenURI);
      if (corsRestrictedDomains.some(domain => urlObj.hostname.includes(domain))) {
        // Skip this request to avoid CORS errors
        return null;
      }
      
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000); // 6 second timeout (reduced)
        
        const response = await fetch(tokenURI, { 
          signal: controller.signal,
          headers: {
            'Accept': 'application/json',
          },
          // Add mode to handle CORS gracefully
          mode: 'cors',
          credentials: 'omit',
          // Cache control to reduce redundant requests
          cache: 'default',
        });
        
        clearTimeout(timeoutId);
        
        // Handle rate limiting and other non-OK responses
        if (!response.ok) {
          return null;
        }
        
        const metadata = await response.json();
        
        // Validate metadata structure
        if (!metadata || typeof metadata !== 'object') {
          return null;
        }
        
        // Process image URL in metadata if it's IPFS - use fetchImageFromIPFSGateways to try multiple gateways
        if (metadata.image && typeof metadata.image === 'string') {
          const workingImageUrl = await fetchImageFromIPFSGateways(metadata.image);
          if (workingImageUrl) {
            metadata.image = workingImageUrl;
          } else {
            // If all gateways failed, try to extract hash and use first gateway as fallback
            const imageHash = extractIPFSHash(metadata.image);
            if (imageHash) {
              metadata.image = `${IPFS_GATEWAYS[0]}${imageHash}`;
            }
            // If image is already HTTP/HTTPS, keep it as is
          }
        }
        
        return metadata as NFTMetadata;
      } catch (e: any) {
        // Silently handle CORS and network errors (expected in many cases)
        if (e.name === 'AbortError') {
          // Timeout - don't log, just return null
          return null;
        } else if (e?.message?.includes('CORS') || e?.message?.includes('Failed to fetch')) {
          // CORS or network error - expected for many servers
          return null;
        }
        return null;
      }
    }
    
    // Unsupported tokenURI format - silently return null
    return null;
  } catch (error: any) {
    // Silently handle all errors - CORS, network, etc.
    return null;
  }
}

// Verify if an image URL actually loads
export async function verifyImageLoads(imageUrl: string): Promise<boolean> {
  if (!imageUrl || typeof imageUrl !== 'string' || imageUrl.trim() === '') {
    return false;
  }
  
  return new Promise((resolve) => {
    const img = new Image();
    let resolved = false;
    
    const cleanup = () => {
      if (resolved) return;
      resolved = true;
      img.onload = null;
      img.onerror = null;
      img.src = '';
    };
    
    const timeout = setTimeout(() => {
      cleanup();
      resolve(false);
    }, 12000); // 12 second timeout (increased for slow gateways)
    
    img.onload = () => {
      // Verify image actually has dimensions (not a placeholder or error)
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        cleanup();
        clearTimeout(timeout);
        resolve(true);
      } else {
        // Image loaded but has no dimensions (likely an error)
        cleanup();
        clearTimeout(timeout);
        resolve(false);
      }
    };
    
    img.onerror = () => {
      cleanup();
      clearTimeout(timeout);
      resolve(false);
    };
    
    // Set crossOrigin for CORS-enabled gateways
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    
    img.src = imageUrl;
  });
}

// Analyze trait distribution across all NFTs
export function analyzeTraitDistribution(nfts: Array<{ traits: Record<string, string> }>): Record<string, Record<string, number>> {
  const distribution: Record<string, Record<string, number>> = {};
  
  nfts.forEach(nft => {
    Object.entries(nft.traits).forEach(([traitType, traitValue]) => {
      if (!distribution[traitType]) {
        distribution[traitType] = {};
      }
      const value = String(traitValue);
      distribution[traitType][value] = (distribution[traitType][value] || 0) + 1;
    });
  });
  
  return distribution;
}

// Calculate rarity score for a single trait value
export function calculateTraitRarity(traitType: string, traitValue: string, distribution: Record<string, Record<string, number>>, totalSupply: number): number {
  const value = String(traitValue);
  
  if (!distribution[traitType] || !distribution[traitType][value]) {
    return 100; // If trait doesn't exist, consider it very rare
  }
  
  const count = distribution[traitType][value];
  const rarity = (count / totalSupply) * 100;
  return rarity;
}

// Calculate overall rarity score for an NFT (average rarity score)
export function calculateNFTRarity(nft: { traits: Record<string, string> }, distribution: Record<string, Record<string, number>>, totalSupply: number): number {
  const traitRarities: number[] = [];
  
  Object.entries(nft.traits).forEach(([traitType, traitValue]) => {
    const rarity = calculateTraitRarity(traitType, traitValue, distribution, totalSupply);
    traitRarities.push(rarity);
  });
  
  if (traitRarities.length === 0) {
    return 0;
  }
  
  // Average rarity (lower is rarer)
  const averageRarity = traitRarities.reduce((sum, r) => sum + r, 0) / traitRarities.length;
  
  // Convert to rarity score (lower percentage = higher rarity score)
  // Inverse relationship: 1% rarity = 100 score, 50% rarity = 2 score
  const rarityScore = 100 / averageRarity;
  
  return rarityScore;
}

// Collection statistics interface
export interface CollectionStats {
  floorPrice: number;
  volume24h: number;
  change24h: number;
  listedCount: number;
  owners?: number;
  dormantDays?: number;
}

// Fetch collection statistics from blockchain events
export async function fetchCollectionStats(contractAddress: string, blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'): Promise<CollectionStats> {
  try {
    let rpcUrl = ETH_RPC_URL;
    if (blockchain === 'kaia') {
      rpcUrl = KAIA_RPC_URL;
    } else if (blockchain === 'terra') {
      rpcUrl = 'https://terra-classic-lcd.publicnode.com';
    } else if (blockchain === 'zora') {
      rpcUrl = ZORA_RPC_URL;
    }
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);

    // Get Transfer events from last 24 hours
    const currentBlock = await provider.getBlockNumber();
    // Approximate blocks per day (varies by chain)
    const blocksPerDay = blockchain === 'ethereum' || blockchain === 'zora' ? 7200 : blockchain === 'kaia' ? 86400 : 7200;
    const fromBlock = Math.max(0, currentBlock - blocksPerDay);
    
    // Transfer event signature: Transfer(address,address,uint256)
    const transferFilter = contract.filters.Transfer();
    
    try {
      const events = await contract.queryFilter(transferFilter, fromBlock, currentBlock);
      
      // Calculate owners count (unique addresses)
      const ownerSet = new Set<string>();
      const transactions24h = new Map<string, number>(); // tokenId -> blockNumber
      
      events.forEach(event => {
        // Type guard: check if event is EventLog (has args)
        if ('args' in event && event.args) {
          const eventLog = event as EventLog;
          if (eventLog.args && typeof eventLog.args === 'object' && 'to' in eventLog.args) {
            const toAddress = eventLog.args.to;
            if (toAddress && toAddress !== '0x0000000000000000000000000000000000000000') {
              ownerSet.add(String(toAddress));
            }
          }
          // Track transactions per token
          if (eventLog.args && typeof eventLog.args === 'object' && 'tokenId' in eventLog.args) {
            const tokenId = eventLog.args.tokenId;
            if (tokenId) {
              transactions24h.set(String(tokenId), eventLog.blockNumber || 0);
            }
          }
        }
      });
      
      const transferCount24h = events.length;
      
      const blocks48h = blocksPerDay * 2;
      const fromBlock48h = Math.max(0, currentBlock - blocks48h);
      const events48h = await contract.queryFilter(transferFilter, fromBlock48h, currentBlock);
      
      const estimatedVolume24h = transferCount24h * 0.1;
      
      // Calculate change24h (compare 0-24h vs 24-48h transfer counts)
      const recentCount = transferCount24h;
      const previousCount = Math.max(0, events48h.length - recentCount);
      const change24h = previousCount > 0 
        ? ((recentCount - previousCount) / previousCount) * 100 
        : 0;
      
      // Calculate dormant days (days since last transfer)
      let dormantDays = 999; // Default to high number if no transfers
      if (events.length > 0) {
        const lastEvent = events[events.length - 1];
        if (lastEvent && lastEvent.blockNumber) {
          const lastBlock = await provider.getBlock(lastEvent.blockNumber);
          if (lastBlock && lastBlock.timestamp) {
            const lastTransferTime = lastBlock.timestamp;
            const currentTime = Math.floor(Date.now() / 1000);
            const secondsSinceLastTransfer = currentTime - lastTransferTime;
            dormantDays = Math.floor(secondsSinceLastTransfer / 86400); // Convert to days
          }
        }
      } else {
        // No transfers found - check if contract has any NFTs
        try {
          const totalSupply = await contract.totalSupply();
          if (totalSupply && Number(totalSupply) > 0) {
            // Has NFTs but no transfers - likely dormant from mint
            dormantDays = 999;
          }
        } catch (e) {
          // totalSupply not available
        }
      }
      
      // For now, return estimated values - actual floorPrice and listedCount require marketplace data
      return {
        floorPrice: 0, // Requires marketplace contract query
        volume24h: estimatedVolume24h,
        change24h: change24h,
        listedCount: 0, // Requires marketplace contract query
        owners: ownerSet.size,
        dormantDays: dormantDays,
      };
    } catch (e) {
      // If events query fails, return defaults
      return {
        floorPrice: 0,
        volume24h: 0,
        change24h: 0,
        listedCount: 0,
      };
    }
  } catch (error) {
    return {
      floorPrice: 0,
      volume24h: 0,
      change24h: 0,
      listedCount: 0,
    };
  }
}

// Fetch contract data from blockchain (Ethereum, Kaia, Terra, or Zora)
export async function fetchContractData(contractAddress: string, blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'): Promise<{
  name: string;
  totalSupply: number;
  symbol?: string;
}> {
  try {
    let rpcUrl = ETH_RPC_URL;
    if (blockchain === 'kaia') {
      rpcUrl = KAIA_RPC_URL;
    } else if (blockchain === 'terra') {
      rpcUrl = 'https://terra-classic-lcd.publicnode.com';
    } else if (blockchain === 'zora') {
      rpcUrl = ZORA_RPC_URL;
    }
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);
    
    // Fetch contract name
    let name = '';
    try {
      name = await contract.name();
    } catch (e) {
      // If name() fails, use contract address
      name = `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`;
    }
    
    // Fetch totalSupply (not all contracts support this)
    let totalSupply = 0;
    try {
      const supply = await contract.totalSupply();
      totalSupply = Number(supply);
    } catch (e) {
      // totalSupply() not available - silently handle
    }
    
    // Fetch symbol (optional)
    let symbol = '';
    try {
      symbol = await contract.symbol();
    } catch (e) {
      // Symbol is optional
    }
    
    return { name, totalSupply, symbol };
  } catch (error) {
    // Silently handle errors - return fallback data
    return {
      name: `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`,
      totalSupply: 0,
    };
  }
}

