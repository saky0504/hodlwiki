import { ethers, type EventLog } from 'ethers';
import { getIPFSImageUrl, getIPFSMetadata } from './ipfsCDN';

// ERC-721 ABI (minimal interface for name, symbol, totalSupply, tokenURI)
const ERC721_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function totalSupply() view returns (uint256)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function supportsInterface(bytes4 interfaceId) view returns (bool)',
];

// ERC-1155 ABI (includes optional name() and symbol() functions used by many implementations)
const ERC1155_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function uri(uint256 tokenId) view returns (string)',
  'function balanceOf(address account, uint256 id) view returns (uint256)',
  'function supportsInterface(bytes4 interfaceId) view returns (bool)',
  'event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)',
  'event TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values)',
];

// KIP-721 ABI (Kaia NFT standard, same as ERC-721)
const KIP721_ABI = ERC721_ABI;

// KIP-37 ABI (Kaia Multi Token standard, same as ERC-1155)
const KIP37_ABI = ERC1155_ABI;

// KIP-1155 ABI (Kaia Multi Token standard, same as ERC-1155)
const KIP1155_ABI = ERC1155_ABI;

// Interface IDs
const ERC721_INTERFACE_ID = '0x80ac58cd'; // ERC721 / KIP-721 (same interface ID)
const ERC1155_INTERFACE_ID = '0xd9b67a26'; // ERC1155 / KIP-37 / KIP-1155 (same interface ID)

// RPC 엔드포인트 - 개발 모드에서는 프록시 사용 (CORS 해결)
// 브라우저(Vite) 환경에서만 import.meta.env 를 사용하고,
// Node/배치(tsx, scripts) 환경에서는 항상 프로덕션 RPC URL을 사용하도록 안전하게 처리
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const isDev =
  typeof window !== 'undefined' &&
  typeof (import.meta as any) !== 'undefined' &&
  !!(import.meta as any).env?.DEV;

// 안전한 DEV 체크 함수 (Node.js 환경에서도 작동)
function isDevMode(): boolean {
  try {
    return typeof window !== 'undefined' &&
           typeof (import.meta as any) !== 'undefined' &&
           !!(import.meta as any).env?.DEV;
  } catch {
    return false;
  }
}

// fetchContractData 캐시 및 중복 호출 방지
const contractDataCache = new Map<string, Promise<{ name: string; totalSupply: number; symbol?: string; contractType?: 'ERC721' | 'ERC1155' | 'unknown' }>>();
const contractDataResults = new Map<string, { name: string; totalSupply: number; symbol?: string; contractType?: 'ERC721' | 'ERC1155' | 'unknown' }>();
const CACHE_TTL = 60000; // 1분 캐시
const cacheTimestamps = new Map<string, number>();

// 실패한 호출 추적 (일정 기간 동안 재호출 방지)
const failedContractDataCalls = new Map<string, number>(); // cacheKey -> 실패 시간
const FAILED_CALL_TTL = 60 * 60 * 1000; // 1시간 동안 재호출하지 않음

const failedNFTMetadataCalls = new Map<string, number>(); // `${contractAddress}-${tokenId}-${blockchain}` -> 실패 시간
const FAILED_NFT_METADATA_TTL = 60 * 60 * 1000; // 1시간 동안 재호출하지 않음

const failedCollectionStatsCalls = new Map<string, number>(); // cacheKey -> 실패 시간
const FAILED_COLLECTION_STATS_TTL = 60 * 60 * 1000; // 1시간 동안 재호출하지 않음

const failedNFTOwnerCalls = new Map<string, number>(); // `${contractAddress}-${tokenId}-${blockchain}` -> 실패 시간
const FAILED_NFT_OWNER_TTL = 60 * 60 * 1000; // 1시간 동안 재호출하지 않음

const failedNFTTransactionHistoryCalls = new Map<string, number>(); // `${contractAddress}-${tokenId}-${blockchain}` -> 실패 시간
const FAILED_NFT_TRANSACTION_HISTORY_TTL = 60 * 60 * 1000; // 1시간 동안 재호출하지 않음

// fetchCollectionStats 캐시 및 중복 호출 방지
const collectionStatsCache = new Map<string, Promise<{ floorPrice: number; volume24h: number; change24h: number; listedCount: number; owners?: number; dormantDays?: number; hasActivity24h?: boolean }>>();
const collectionStatsResults = new Map<string, { floorPrice: number; volume24h: number; change24h: number; listedCount: number; owners?: number; dormantDays?: number; hasActivity24h?: boolean }>();
const statsCacheTimestamps = new Map<string, number>();
// 개발 모드에서도 실제 RPC URL 사용 (ethers.js는 상대 경로를 지원하지 않음)
// CORS를 지원하는 Ethereum RPC 엔드포인트 사용
const ETH_RPC_URL = 'https://ethereum.publicnode.com'; // CORS 지원
// Kaia mainnet RPC endpoints (multiple fallbacks)
// 실제로 작동하는 RPC 엔드포인트 우선 사용 (klaytn이 아닌 kaia 전용)
const KAIA_RPC_URLS = [
  'https://public-en.node.kaia.io', // Kaia 공식 public RPC (primary)
  'https://kaia-rpc.publicnode.com', // PublicNode Kaia RPC (fallback)
];
const KAIA_RPC_URL = KAIA_RPC_URLS[0]; // Primary RPC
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

      let response: Response | null = null;
      try {
        response = await fetch(url, {
          signal: controller.signal,
          headers: isImage
            ? { 'Accept': 'image/*' }
            : { 'Accept': 'application/json' },
          mode: 'cors',
          credentials: 'omit',
          cache: 'default',
        });
        clearTimeout(timeoutId);
      } catch (e) {
        clearTimeout(timeoutId);
        // Silently continue to next gateway on CORS/network errors
        continue;
      }

      if (!response || !response.ok) {
        continue;
      }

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

export async function fetchImageFromIPFSGateways(imageUrl: string): Promise<string | null> {
  return getIPFSImageUrl(imageUrl, {
    timeout: 8000,
    useCache: true,
  });
}

/**
 * Fetch NFT metadata from tokenURI (Ethereum or Kaia)
 * 규칙: Supabase 먼저 확인 → 없으면 RPC 호출 → 실패 시 실패 캐시 저장 (1시간) → 성공 시 Supabase 저장
 */
export async function fetchNFTMetadata(
  contractAddress: string,
  tokenId: string,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum',
): Promise<NFTMetadata | null> {
  const normalizedAddress = contractAddress.toLowerCase();
  const cacheKey = `${normalizedAddress}-${tokenId}-${blockchain}`;
  const now = Date.now();

  // 실패한 호출 확인 (일정 기간 동안 재호출하지 않음)
  const failedTime = failedNFTMetadataCalls.get(cacheKey);
  if (failedTime && (now - failedTime) < FAILED_NFT_METADATA_TTL) {
    // 실패한 호출이 TTL 내에 있으면 즉시 null 반환 (재호출하지 않음)
    return null;
  }

  // 1. Try to fetch from Supabase first (Cache Layer)
  try {
    // Dynamic import to avoid circular dependencies if any, and ensure it's only used here
    const { supabase } = await import('./supabaseClient');

    const { data, error } = await supabase
      .from('nfts')
      .select('*')
      .eq('contract_address', normalizedAddress)
      .eq('token_id', tokenId)
      .maybeSingle();

    if (!error && data) {
      // Cache Hit!
      if (data.metadata && typeof data.metadata === 'object') {
        return data.metadata as NFTMetadata;
      }

      // Fallback: construct metadata from columns if metadata json is missing
      if (data.name || data.image) {
        return {
          name: data.name,
          image: data.image,
          description: data.description || '',
          attributes: [],
        } as NFTMetadata;
      }
    }
  } catch {
    // Silent fail on cache check - proceed to fetch
  }

  // 1. Supabase에서 먼저 확인 (캐시 확인)
  try {
    const { supabase } = await import('./supabaseClient');
    const { data, error } = await supabase
      .from('nfts')
      .select('*')
      .eq('contract_address', normalizedAddress)
      .eq('token_id', tokenId)
      .maybeSingle();

    if (!error && data) {
      // Supabase에 있으면 즉시 반환 (RPC 호출 없음)
      if (data.metadata && typeof data.metadata === 'object') {
        return data.metadata as NFTMetadata;
      }
      if (data.name || data.image) {
        return {
          name: data.name,
          image: data.image,
          description: data.description || '',
          attributes: [],
        } as NFTMetadata;
      }
    }
  } catch {
    // Supabase 확인 실패 시 RPC 호출로 진행
  }

  // 2. Supabase에 없으면 RPC 호출 (한 번만, 실패하면 실패 캐시에 저장되어 재호출 안 함)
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

    // Provider 생성 시 네트워크 정보 명시적으로 제공 (klaytn이 아닌 kaia)
    let networkConfig: any = undefined;
    if (blockchain === 'kaia') {
      networkConfig = {
        name: 'kaia', // klaytn이 아님
        chainId: 8217,
      };
    }
    
    const provider = new ethers.JsonRpcProvider(rpcUrl, networkConfig, {
      staticNetwork: true,
    });
    
    // Detect contract type (ERC721/ERC1155 or KIP-721/KIP-37/KIP-1155)
    // Kaia 네트워크에서는 KIP 표준을 우선 시도, 그 외에는 ERC 표준 시도
    const isKaia = blockchain === 'kaia';
    const nftABI = isKaia ? KIP721_ABI : ERC721_ABI;
    const multiTokenABI = isKaia ? KIP37_ABI : ERC1155_ABI;
    
    type ContractType = 'ERC721' | 'ERC1155' | 'KIP-721' | 'KIP-37' | 'KIP-1155' | 'unknown';
    let contractType: ContractType = 'unknown';
    
    // First try NFT standard (ERC721/KIP-721) tokenURI
    try {
      const testContract = new ethers.Contract(contractAddress, nftABI, provider);
      const testURI = await Promise.race([
        testContract.tokenURI(tokenId),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
      ]) as string;
      if (testURI && testURI.trim() !== '' && testURI !== 'null') {
        contractType = isKaia ? 'KIP-721' : 'ERC721';
      }
    } catch {
      // NFT standard failed, try Multi Token standard (ERC1155/KIP-37/KIP-1155)
      try {
        const testMultiToken = new ethers.Contract(contractAddress, multiTokenABI, provider);
        const testURI = await Promise.race([
          testMultiToken.uri(tokenId),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
        ]) as string;
        if (testURI && testURI.trim() !== '' && testURI !== 'null') {
          if (isKaia) {
            // Kaia에서는 KIP-37과 KIP-1155를 구분하기 어려우므로 KIP-37로 표시
            contractType = 'KIP-37';
          } else {
            contractType = 'ERC1155';
          }
        }
      } catch {
        // Both failed, try supportsInterface
        try {
          const testContract = new ethers.Contract(contractAddress, nftABI, provider);
          const isNFT = await testContract.supportsInterface(ERC721_INTERFACE_ID).catch(() => false);
          if (isNFT) {
            contractType = isKaia ? 'KIP-721' : 'ERC721';
          } else {
            const testMultiToken = new ethers.Contract(contractAddress, multiTokenABI, provider);
            const isMultiToken = await testMultiToken.supportsInterface(ERC1155_INTERFACE_ID).catch(() => false);
            if (isMultiToken) {
              if (isKaia) {
                contractType = 'KIP-37';
              } else {
                contractType = 'ERC1155';
              }
            } else {
              // Default to NFT standard
              contractType = isKaia ? 'KIP-721' : 'ERC721';
            }
          }
        } catch {
          // Default to NFT standard
          contractType = isKaia ? 'KIP-721' : 'ERC721';
        }
      }
    }

    // Get tokenURI/uri from contract based on type
    let tokenURI: string;
    try {
      if (contractType === 'ERC1155' || contractType === 'KIP-37') {
        const contract = new ethers.Contract(contractAddress, multiTokenABI, provider);
        tokenURI = await contract.uri(tokenId);
      } else {
        // Default to NFT standard (ERC721/KIP-721) or unknown (try NFT first)
        const contract = new ethers.Contract(contractAddress, nftABI, provider);
        tokenURI = await contract.tokenURI(tokenId);
      }

      // Check if tokenURI is empty or invalid
      if (!tokenURI || tokenURI.trim() === '' || tokenURI === 'null' || tokenURI === 'undefined') {
        return null;
      }
    } catch (e: any) {
      // Token doesn't exist or revert - this is expected for some token IDs
      return null;
    }

    // Handle IPFS URLs - use IPFS CDN with caching
    const ipfsHash = extractIPFSHash(tokenURI);
    let metadata: any = null;

    // IPFS URL 확인
    const isIPFS = ipfsHash || tokenURI.startsWith('ipfs://') || tokenURI.includes('/ipfs/');

    if (isIPFS) {
      // Use IPFS CDN to fetch metadata with caching support
      try {
        metadata = await getIPFSMetadata(tokenURI, {
          timeout: 10000,
          useCache: true,
        });

        if (metadata && typeof metadata === 'object') {
          // Process image URL in metadata if it's IPFS - use IPFS CDN for images too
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
        }
      } catch (error: any) {
        // Silent fail
      }
    } else if (tokenURI.startsWith('data:application/json')) {
      // Handle data URIs
      try {
        const base64Data = tokenURI.split(',')[1];
        const jsonData = JSON.parse(atob(base64Data));
        metadata = jsonData;
      } catch (e) {
        // Silently handle parse errors
      }
    } else if (tokenURI.startsWith('http://') || tokenURI.startsWith('https://')) {
      const httpIPFSHash = extractIPFSHash(tokenURI);
      if (httpIPFSHash) {
        metadata = await getIPFSMetadata(tokenURI, {
          timeout: 10000,
          useCache: true,
        });
      } else {
        // Normal HTTP fetch
        // Skip known CORS-restricted domains to avoid console spam
        const corsRestrictedDomains = [
          'data.metatoydragonz.io',
          'metatoydragonz.io',
          // Add other known problematic domains here
        ];

        const urlObj = new URL(tokenURI);
        if (!corsRestrictedDomains.some(domain => urlObj.hostname.includes(domain))) {
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 6000); // 6 second timeout

            let response: Response | null = null;
            try {
              response = await fetch(tokenURI, {
                signal: controller.signal,
                headers: { 'Accept': 'application/json' },
                mode: 'cors',
                credentials: 'omit',
                cache: 'default',
              }).catch(() => null);
              clearTimeout(timeoutId);
            } catch (e) {
              clearTimeout(timeoutId);
              response = null;
            }

            if (response && response.ok) {
              metadata = await response.json();
            }
          } catch (e) {
            // Ignore errors
          }
        }
      }

      // Post-process HTTP fetched metadata
      if (metadata && typeof metadata === 'object') {
        // Process image URL in metadata if it's IPFS
        if (metadata.image && typeof metadata.image === 'string') {
          const workingImageUrl = await fetchImageFromIPFSGateways(metadata.image);
          if (workingImageUrl) {
            metadata.image = workingImageUrl;
          } else {
            const imageHash = extractIPFSHash(metadata.image);
            if (imageHash) {
              metadata.image = `${IPFS_GATEWAYS[0]}${imageHash}`;
            }
          }
        }
      }
    }

    // If we successfully fetched metadata, save it to Supabase (Cache Fill)
    if (metadata) {
      const finalMetadata = metadata as NFTMetadata;

      // 성공 시 실패 기록 제거 (다음에 다시 시도 가능)
      failedNFTMetadataCalls.delete(cacheKey);

      // Async save to Supabase (don't await to keep UI fast)
      import('./supabaseClient')
        .then(({ supabase }) => {
          return supabase
            .from('nfts')
            .upsert(
              {
                contract_address: normalizedAddress,
                token_id: tokenId,
                name: finalMetadata.name || `${normalizedAddress} #${tokenId}`,
                description: finalMetadata.description || null,
                image: finalMetadata.image || '',
                metadata: finalMetadata,
              },
              { onConflict: 'contract_address,token_id' },
            );
        }).catch(() => {
          // Ignore Supabase cache write errors in client-side context
        });

      return finalMetadata;
    }

    // metadata가 null이면 실패 기록 추가
    failedNFTMetadataCalls.set(cacheKey, Date.now());
    return null;
  } catch (error: any) {
    // 실패 시 실패 기록에 추가
    failedNFTMetadataCalls.set(cacheKey, Date.now());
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

    // Set crossOrigin only for known CORS-enabled gateways to reduce errors
    // Most IPFS gateways support CORS, but we'll set it conditionally
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      // Only set crossOrigin for IPFS gateways (they support CORS)
      const isIPFSGateway = IPFS_GATEWAYS.some(gateway => imageUrl.startsWith(gateway));
      if (isIPFSGateway) {
        img.crossOrigin = 'anonymous';
      }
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
  hasActivity24h?: boolean; // 24시간 내 거래 내역이 있는지
}

// Fetch collection statistics from blockchain events
/**
 * Fetch collection statistics
 * 규칙: 실패 캐시 확인 → 없으면 RPC 호출 → 실패 시 실패 캐시 저장 (1시간) → 성공 시 캐시 저장
 */
export async function fetchCollectionStats(contractAddress: string, blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'): Promise<CollectionStats> {
  const cacheKey = `${contractAddress.toLowerCase()}-${blockchain}`;
  const now = Date.now();
  
  // 실패한 호출 확인 (일정 기간 동안 재호출하지 않음)
  const failedTime = failedCollectionStatsCalls.get(cacheKey);
  if (failedTime && (now - failedTime) < FAILED_COLLECTION_STATS_TTL) {
    // 실패한 호출이 TTL 내에 있으면 즉시 fallback 반환 (재호출하지 않음)
    return {
      floorPrice: 0,
      volume24h: 0,
      change24h: 0,
      listedCount: 0,
      hasActivity24h: false,
    };
  }
  
  // 캐시 확인
  const cachedResult = collectionStatsResults.get(cacheKey);
  const cacheTime = statsCacheTimestamps.get(cacheKey);
  if (cachedResult && cacheTime && (now - cacheTime) < CACHE_TTL) {
      // Cache hit (디버그 로그 제거)
    return cachedResult;
  }
  
  // 진행 중인 요청이 있으면 재사용
  const existingPromise = collectionStatsCache.get(cacheKey);
  if (existingPromise) {
      // Reusing existing request (디버그 로그 제거)
    return existingPromise;
  }
  
  // 새 요청 생성
  const promise = fetchCollectionStatsInternal(contractAddress, blockchain)
    .catch((error) => {
      // 실패 시 실패 기록에 추가
      failedCollectionStatsCalls.set(cacheKey, Date.now());
      // 실패한 호출은 fallback 반환
      return {
        floorPrice: 0,
        volume24h: 0,
        change24h: 0,
        listedCount: 0,
        hasActivity24h: false,
      };
    });
  collectionStatsCache.set(cacheKey, promise);
  
  try {
    const result = await promise;
    // 성공 시 실패 기록 제거 (다음에 다시 시도 가능)
    failedCollectionStatsCalls.delete(cacheKey);
    // 결과 캐싱
    collectionStatsResults.set(cacheKey, result);
    statsCacheTimestamps.set(cacheKey, Date.now());
    return result;
  } finally {
    // 완료 후 진행 중인 요청 캐시에서 제거
    collectionStatsCache.delete(cacheKey);
  }
}

async function fetchCollectionStatsInternal(contractAddress: string, blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'): Promise<CollectionStats> {
  try {
    let rpcUrl = ETH_RPC_URL;
    if (blockchain === 'kaia') {
      rpcUrl = KAIA_RPC_URL;
    } else if (blockchain === 'terra') {
      rpcUrl = 'https://terra-classic-lcd.publicnode.com';
    } else if (blockchain === 'zora') {
      rpcUrl = ZORA_RPC_URL;
    }
    
    // Provider 생성 시 네트워크 정보 명시적으로 제공 (klaytn이 아닌 kaia)
    let networkConfig: any = undefined;
    if (blockchain === 'kaia') {
      networkConfig = {
        name: 'kaia', // klaytn이 아님
        chainId: 8217,
      };
    }
    
    const provider = new ethers.JsonRpcProvider(rpcUrl, networkConfig, {
      staticNetwork: true,
    });
    // Kaia 네트워크에서는 KIP-721을 사용하지만, 인터페이스는 동일하므로 ERC721_ABI 사용 가능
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

      // 24시간 내 거래 내역이 있는지 확인
      const hasActivity24h = transferCount24h > 0;

      // For now, return estimated values - actual floorPrice and listedCount require marketplace data
      return {
        floorPrice: 0, // Requires marketplace contract query
        volume24h: estimatedVolume24h,
        change24h: change24h,
        listedCount: 0, // Requires marketplace contract query
        owners: ownerSet.size,
        dormantDays: dormantDays,
        hasActivity24h: hasActivity24h,
      };
    } catch (e) {
      // If events query fails, return defaults
      return {
        floorPrice: 0,
        volume24h: 0,
        change24h: 0,
        listedCount: 0,
        hasActivity24h: false,
      };
    }
  } catch (error) {
    return {
      floorPrice: 0,
      volume24h: 0,
      change24h: 0,
      listedCount: 0,
      hasActivity24h: false,
    };
  }
}

// Fetch contract data from blockchain (Ethereum, Kaia, Terra, or Zora)
/**
 * Fetch contract data (name, symbol, totalSupply, contractType)
 * 규칙: 실패 캐시 확인 → Supabase 먼저 확인 → 없으면 RPC 호출 → 실패 시 실패 캐시 저장 (1시간) → 성공 시 Supabase 저장
 */
export async function fetchContractData(
  contractAddress: string,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum',
): Promise<{
  name: string;
  totalSupply: number;
  symbol?: string;
  contractType?: 'ERC721' | 'ERC1155' | 'unknown';
}> {
  const cacheKey = `${contractAddress.toLowerCase()}-${blockchain}`;
  const now = Date.now();
  
  // 실패한 호출 확인 (일정 기간 동안 재호출하지 않음)
  const failedTime = failedContractDataCalls.get(cacheKey);
  if (failedTime && (now - failedTime) < FAILED_CALL_TTL) {
    // 실패한 호출이 TTL 내에 있으면 즉시 fallback 반환 (재호출하지 않음)
    return {
      name: `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`,
      totalSupply: 0,
      contractType: 'unknown' as const,
    };
  }
  
  // 캐시 확인
  const cachedResult = contractDataResults.get(cacheKey);
  const cacheTime = cacheTimestamps.get(cacheKey);
  if (cachedResult && cacheTime && (now - cacheTime) < CACHE_TTL) {
      // Cache hit (디버그 로그 제거)
    return cachedResult;
  }
  
  // 진행 중인 요청이 있으면 재사용
  const existingPromise = contractDataCache.get(cacheKey);
  if (existingPromise) {
      // Reusing existing request (디버그 로그 제거)
    return existingPromise;
  }
  
  // 새 요청 생성
  const promise = fetchContractDataInternal(contractAddress, blockchain)
    .catch((error) => {
      // 실패 시 실패 기록에 추가
      failedContractDataCalls.set(cacheKey, Date.now());
      // 실패한 호출은 fallback 반환
      return {
        name: `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`,
        totalSupply: 0,
        contractType: 'unknown' as const,
      };
    });
  contractDataCache.set(cacheKey, promise);
  
  try {
    const result = await promise;
    // 성공 시 실패 기록 제거 (다음에 다시 시도 가능)
    failedContractDataCalls.delete(cacheKey);
    // 결과 캐싱
    contractDataResults.set(cacheKey, result);
    cacheTimestamps.set(cacheKey, Date.now());
    return result;
  } finally {
    // 완료 후 진행 중인 요청 캐시에서 제거
    contractDataCache.delete(cacheKey);
  }
}

async function fetchContractDataInternal(
  contractAddress: string,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum',
): Promise<{
  name: string;
  totalSupply: number;
  symbol?: string;
  contractType?: 'ERC721' | 'ERC1155' | 'unknown';
}> {
  // 디버그 로그 제거 (콘솔 스팸 방지)
  
  const normalizedAddress = contractAddress.toLowerCase();

  // collections 테이블 조회 제거 (404 에러 방지 - 테이블이 존재하지 않음)
  // 바로 온체인에서 가져오기
  // Supabase collections 테이블은 존재하지 않으므로 조회하지 않음
  return await fetchContractDataFromOnChain(contractAddress, blockchain, normalizedAddress);
}

async function fetchContractDataFromOnChain(
  contractAddress: string,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora',
  normalizedAddress: string,
): Promise<{
  name: string;
  totalSupply: number;
  symbol?: string;
  contractType?: 'ERC721' | 'ERC1155' | 'unknown';
}> {
  // 1. Supabase에서 먼저 확인 (캐시 확인)
  try {
    const { supabase } = await import('./supabaseClient');
    const { data, error } = await supabase
      .from('collections')
      .select('*')
      .eq('contract_address', normalizedAddress)
      .maybeSingle();

    if (!error && data) {
      // Supabase에 있으면 즉시 반환 (RPC 호출 없음)
      return {
        name: data.name || `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`,
        totalSupply: data.total_supply || 0,
        symbol: data.symbol || undefined,
        contractType: 'unknown' as const,
      };
    }
  } catch {
    // Supabase 확인 실패 시 RPC 호출로 진행
  }

  // 2. Supabase에 없으면 RPC 호출 (한 번만, 실패하면 실패 캐시에 저장되어 재호출 안 함)
  try {
    // 캐시된 값 (이미 Supabase에서 가져온 경우)
    let cachedTotalSupply: number | null = null;
    let cachedSymbol: string | undefined = undefined;

    let rpcUrl = ETH_RPC_URL;
    let useProxy = false;

    if (blockchain === 'kaia') {
      rpcUrl = KAIA_RPC_URL;
    } else if (blockchain === 'terra') {
      rpcUrl = 'https://terra-classic-lcd.publicnode.com';
    } else if (blockchain === 'zora') {
      rpcUrl = ZORA_RPC_URL;
    }

    // Fetch contract data from blockchain

    // Provider 생성 시 네트워크 정보 명시적으로 제공
    // Kaia 네트워크 정보 (chainId: 8217)
    let networkConfig: any = undefined;
    if (blockchain === 'kaia') {
      networkConfig = {
        name: 'kaia',
        chainId: 8217,
      };
    }
    
    const provider = new ethers.JsonRpcProvider(rpcUrl, networkConfig, {
      staticNetwork: true,
    });
    
    // Detect contract type (ERC721/ERC1155 or KIP-721/KIP-37/KIP-1155)
    // Kaia 네트워크에서는 KIP 표준을 우선 시도
    const isKaia = blockchain === 'kaia';
    const nftABI = isKaia ? KIP721_ABI : ERC721_ABI;
    const multiTokenABI = isKaia ? KIP37_ABI : ERC1155_ABI;
    
    let contractType: 'ERC721' | 'ERC1155' | 'unknown' = 'unknown';
    try {
      const testContract = new ethers.Contract(contractAddress, nftABI, provider);
      // CORS나 네트워크 에러는 조용히 처리
      const isNFT = await testContract.supportsInterface(ERC721_INTERFACE_ID).catch((e: any) => {
        const errorMsg = e?.message || String(e);
        // CORS/네트워크 에러는 조용히 처리
        return false;
      });
      if (isNFT) {
        contractType = 'ERC721' as const; // KIP-721도 ERC721로 표시 (호환성)
      } else {
        const testContract1155 = new ethers.Contract(contractAddress, multiTokenABI, provider);
        const isMultiToken = await testContract1155.supportsInterface(ERC1155_INTERFACE_ID).catch(() => false);
        if (isMultiToken) {
          contractType = 'ERC1155' as const; // KIP-37/KIP-1155도 ERC1155로 표시 (호환성)
        }
      }
    } catch (e: any) {
      // CORS나 네트워크 에러는 조용히 처리
      // Fallback: try calling functions
      try {
        const testContract = new ethers.Contract(contractAddress, nftABI, provider);
        await testContract.tokenURI(0);
        contractType = 'ERC721' as const;
      } catch {
        try {
          const testContract1155 = new ethers.Contract(contractAddress, multiTokenABI, provider);
          await testContract1155.uri(0);
          contractType = 'ERC1155' as const;
        } catch {
          contractType = 'unknown' as const;
        }
      }
    }
    
    const contract = contractType === 'ERC1155' 
      ? new ethers.Contract(contractAddress, multiTokenABI, provider)
      : new ethers.Contract(contractAddress, nftABI, provider);

    // Fetch contract name with timeout
    let name = '';
    try {
      // name() 함수 호출에 타임아웃 추가 (5초로 단축)
      name = await Promise.race([
        contract.name(),
        new Promise<string>((_, reject) => 
          setTimeout(() => reject(new Error('name() timeout')), 5000)
        )
      ]);
      
      // name() 성공 (디버그 로그 제거)
    } catch (e: any) {
      // CORS나 네트워크 에러는 조용히 처리 (콘솔 스팸 방지)
      // name() 실패 시 조용히 처리
      
      // If name() fails, try to extract from NFT metadata (fallback only)
      // 빠른 실패를 위해 최소한의 tokenId만 시도 (1개만)
      const tokenIdsToTry = ['0', '1'];
      const extractedNames: string[] = [];
      
      // Try first tokenId only for speed (1개만 시도)
      const firstBatch = tokenIdsToTry.slice(0, 1);
      const metadataPromises = firstBatch.map(tokenId => 
        Promise.race([
          fetchNFTMetadata(contractAddress, tokenId, blockchain),
          new Promise<null>((_, reject) => 
            setTimeout(() => reject(new Error('metadata timeout')), 2000)
          )
        ]).catch(() => null)
      );
      
      const firstResults = await Promise.all(metadataPromises);
      
      for (const metadata of firstResults) {
        if (metadata && metadata.name) {
          // Extract collection name from NFT name (remove # and token ID)
          const nftName = metadata.name;
          // Pattern: "Collection Name #123" or "Collection Name # 123" or "Collection #123"
          const nameMatch = nftName.match(/^(.+?)\s*#\s*\d+/);
          if (nameMatch && nameMatch[1]) {
            const extractedName = nameMatch[1].trim();
            if (extractedName && extractedName.length > 0 && extractedName.length < 100) {
              extractedNames.push(extractedName);
            }
          } else if (!nftName.includes('#')) {
            // If no # in name, it might be the collection name itself
            const extractedName = nftName.trim();
            if (extractedName && extractedName.length > 0 && extractedName.length < 100) {
              extractedNames.push(extractedName);
            }
          }
        }
      }
      
      // If still no name found, try one more tokenId (빠르게 실패)
      if (extractedNames.length === 0 && tokenIdsToTry.length > 1) {
        try {
          const metadata = await Promise.race([
            fetchNFTMetadata(contractAddress, tokenIdsToTry[1], blockchain),
            new Promise<null>((_, reject) => 
              setTimeout(() => reject(new Error('metadata timeout')), 2000)
            )
          ]);
            
          if (metadata && metadata.name) {
            const nftName = metadata.name;
            const nameMatch = nftName.match(/^(.+?)\s*#\s*\d+/);
            if (nameMatch && nameMatch[1]) {
              const extractedName = nameMatch[1].trim();
              if (extractedName && extractedName.length > 0 && extractedName.length < 100) {
                extractedNames.push(extractedName);
              }
            } else if (!nftName.includes('#')) {
              const extractedName = nftName.trim();
              if (extractedName && extractedName.length > 0 && extractedName.length < 100) {
                extractedNames.push(extractedName);
              }
            }
          }
        } catch (metaError) {
          // 메타데이터 추출 실패 시 조용히 처리
        }
      }
      
      // Find the most common name (likely the collection name)
      if (extractedNames.length > 0) {
        const nameCounts = new Map<string, number>();
        extractedNames.forEach(n => {
          nameCounts.set(n, (nameCounts.get(n) || 0) + 1);
        });
        
        // Get the most common name
        let maxCount = 0;
        let mostCommonName = '';
        nameCounts.forEach((count, n) => {
          if (count > maxCount) {
            maxCount = count;
            mostCommonName = n;
          }
        });
        
        if (mostCommonName) {
          name = mostCommonName;
          // Extracted name from metadata (디버그 로그 제거)
        }
      }
      
      // If still no name found, use contract address (last resort)
      if (!name || name === `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`) {
        name = `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`;
      }
    }

    // Fetch totalSupply with timeout (try 블록 안에 있어야 함)
    let totalSupply = 0;
    if (contractType === 'ERC1155') {
      // ERC1155 doesn't have totalSupply(), estimate from events or tokenId range
      totalSupply = await estimateERC1155Supply(contractAddress, provider, blockchain);
    } else {
      // ERC721: try totalSupply() with timeout
      try {
        // totalSupply() 함수 호출에 타임아웃 추가 (5초로 단축)
        const supply = await Promise.race([
          (contract as ethers.Contract).totalSupply(),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('totalSupply() timeout')), 5000)
          )
        ]);
        totalSupply = Number(supply);
        
        if (isDevMode()) {
          // eslint-disable-next-line no-console
          // totalSupply() 성공 (디버그 로그 제거)
        }
        
        // totalSupply() 성공 시 바로 사용하고 대체 방법 시도하지 않음
      } catch (e: any) {
        // CORS나 네트워크 에러는 조용히 처리 (콘솔 스팸 방지)
        const errorMsg = e?.message || String(e);
        const isCorsError = errorMsg.includes('CORS') || errorMsg.includes('Failed to fetch') || errorMsg.includes('network');
        if (isDevMode() && !isCorsError) {
          // eslint-disable-next-line no-console
          // totalSupply() 실패 (조용히 처리)
        }
        
        // totalSupply() 실패 시에만 대체 방법 시도 (선택적, 빠르게 실패 처리)
        // 대체 방법은 느리므로 간단히 시도만 하고 실패하면 0으로 유지
        try {
          // Method 1: Try Transfer events (mint events from address(0)) - 빠른 시도만
          const currentBlock = await Promise.race([
            provider.getBlockNumber(),
            new Promise<number>((_, reject) => 
              setTimeout(() => reject(new Error('getBlockNumber timeout')), 5000)
            )
          ]);
          
          const fromBlock = Math.max(0, currentBlock - 100000); // 마지막 100k 블록만 확인 (빠르게)

          const transferFilter = contract.filters.Transfer('0x0000000000000000000000000000000000000000');
          const events = await Promise.race([
            contract.queryFilter(transferFilter, fromBlock, currentBlock),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('events timeout')), 5000))
          ]) as any[];

          const mintedTokenIds = new Set<string>();
          events.forEach(event => {
            if ('args' in event && event.args && typeof event.args === 'object' && 'tokenId' in event.args) {
              const tokenId = event.args.tokenId;
              if (tokenId) mintedTokenIds.add(String(tokenId));
            }
          });

          if (mintedTokenIds.size > 0) {
            totalSupply = mintedTokenIds.size;
            if (isDevMode()) {
              // eslint-disable-next-line no-console
              // totalSupply from events (디버그 로그 제거)
            }
          }
        } catch (e2: any) {
          // 대체 방법도 실패하면 0으로 유지
          // CORS나 네트워크 에러는 조용히 처리 (콘솔 스팸 방지)
          const errorMsg = e2?.message || String(e2);
          const isCorsError = errorMsg.includes('CORS') || errorMsg.includes('Failed to fetch') || errorMsg.includes('network');
          if (isDevMode() && !isCorsError) {
            // eslint-disable-next-line no-console
            // Alternative method failed (조용히 처리)
          }
        }
      }
    }

    // Fetch symbol (optional) - use cached value if available, otherwise fetch from chain
    let symbol = cachedSymbol || '';
    if (!symbol) {
      try {
        symbol = await contract.symbol();
      } catch (e: any) {
        // Symbol is optional
      }
    }

    // Use cached totalSupply if available and valid, otherwise use fetched value
    const finalTotalSupply = cachedTotalSupply !== null && cachedTotalSupply > 0
      ? cachedTotalSupply
      : (typeof totalSupply === 'number' ? totalSupply : 0);

    const result = {
      name: name || `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`,
      totalSupply: finalTotalSupply,
      symbol: symbol || undefined,
      contractType: contractType as 'ERC721' | 'ERC1155' | 'unknown',
    };
    
    // Success (디버그 로그 제거)
    
    // Supabase collections 테이블에 저장 (백그라운드, 실패해도 무시)
    try {
      const { supabase } = await import('./supabaseClient');
      const upsertPromise = supabase
        .from('collections')
        .upsert({
          contract_address: normalizedAddress,
          blockchain: blockchain,
          name: result.name,
          symbol: result.symbol || null,
          total_supply: result.totalSupply,
        }, {
          onConflict: 'contract_address',
        });
      
      // Promise를 기다리지 않고 백그라운드에서 실행
      Promise.resolve(upsertPromise).then(() => {
        // 성공 시 조용히 처리
      }).catch(() => {
        // collections 테이블이 없거나 접근 불가 시 조용히 무시
      });
    } catch (e) {
      // 저장 실패해도 무시 (온체인 데이터는 이미 반환됨)
    }
    
    // 성공 시 실패 기록은 fetchContractData에서 제거됨
    
    return result;
  } catch (error: any) {
    // Error (조용히 처리, 콘솔 스팸 방지)
    // 실패 기록은 fetchContractData의 catch에서 저장됨
    
    // Return fallback data with at least the address
    return {
      name: `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`,
      totalSupply: 0,
      contractType: 'unknown' as const,
    };
  }
}

// Fetch NFT owner
/**
 * Fetch NFT owner address
 * 규칙: 실패 캐시 확인 → 없으면 RPC 호출 → 실패 시 실패 캐시 저장 (1시간)
 */
export async function fetchNFTOwner(contractAddress: string, tokenId: string, blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'): Promise<string> {
  const normalizedAddress = contractAddress.toLowerCase();
  const cacheKey = `${normalizedAddress}-${tokenId}-${blockchain}`;
  const now = Date.now();

  // 실패한 호출 확인 (일정 기간 동안 재호출하지 않음)
  const failedTime = failedNFTOwnerCalls.get(cacheKey);
  if (failedTime && (now - failedTime) < FAILED_NFT_OWNER_TTL) {
    // 실패한 호출이 TTL 내에 있으면 즉시 fallback 반환 (재호출하지 않음)
    return 'Unknown';
  }

  try {
    let rpcUrl = ETH_RPC_URL;
    if (blockchain === 'kaia') {
      rpcUrl = KAIA_RPC_URL;
    } else if (blockchain === 'terra') {
      rpcUrl = 'https://terra-classic-lcd.publicnode.com';
    } else if (blockchain === 'zora') {
      rpcUrl = ZORA_RPC_URL;
    }

    // Provider 생성 시 네트워크 정보 명시적으로 제공 (klaytn이 아닌 kaia)
    let networkConfig: any = undefined;
    if (blockchain === 'kaia') {
      networkConfig = {
        name: 'kaia', // klaytn이 아님
        chainId: 8217,
      };
    }
    
    const provider = new ethers.JsonRpcProvider(rpcUrl, networkConfig, {
      staticNetwork: true,
    });
    // Kaia 네트워크에서는 KIP-721을 사용하지만, 인터페이스는 동일하므로 ERC721_ABI 사용 가능
    const isKaia = blockchain === 'kaia';
    const nftABI = isKaia ? KIP721_ABI : ERC721_ABI;
    const contract = new ethers.Contract(contractAddress, nftABI, provider);

    const owner = await contract.ownerOf(tokenId);
    
    // 성공 시 실패 기록 제거 (다음에 다시 시도 가능)
    failedNFTOwnerCalls.delete(cacheKey);
    
    return owner || 'Unknown';
  } catch (error) {
    // 실패 시 실패 기록에 추가 (1시간 동안 재호출하지 않음)
    failedNFTOwnerCalls.set(cacheKey, Date.now());
    return 'Unknown';
  }
}

export interface Transaction {
  type: 'sale' | 'transfer' | 'mint';
  from: string;
  to: string;
  price?: number;
  time: string;
  txHash: string;
  blockNumber?: number;
}

/**
 * Fetch NFT transaction history
 * 규칙: 실패 캐시 확인 → 없으면 RPC 호출 → 실패 시 실패 캐시 저장 (1시간)
 */
export async function fetchNFTTransactionHistory(contractAddress: string, tokenId: string, blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum'): Promise<Transaction[]> {
  const normalizedAddress = contractAddress.toLowerCase();
  const cacheKey = `${normalizedAddress}-${tokenId}-${blockchain}`;
  const now = Date.now();

  // 실패한 호출 확인 (일정 기간 동안 재호출하지 않음)
  const failedTime = failedNFTTransactionHistoryCalls.get(cacheKey);
  if (failedTime && (now - failedTime) < FAILED_NFT_TRANSACTION_HISTORY_TTL) {
    // 실패한 호출이 TTL 내에 있으면 즉시 빈 배열 반환 (재호출하지 않음)
    return [];
  }

  try {
    let rpcUrl = ETH_RPC_URL;
    if (blockchain === 'kaia') {
      rpcUrl = KAIA_RPC_URL;
    } else if (blockchain === 'terra') {
      rpcUrl = 'https://terra-classic-lcd.publicnode.com';
    } else if (blockchain === 'zora') {
      rpcUrl = ZORA_RPC_URL;
    }

    // Provider 생성 시 네트워크 정보 명시적으로 제공 (klaytn이 아닌 kaia)
    let networkConfig: any = undefined;
    if (blockchain === 'kaia') {
      networkConfig = {
        name: 'kaia', // klaytn이 아님
        chainId: 8217,
      };
    }
    
    const provider = new ethers.JsonRpcProvider(rpcUrl, networkConfig, {
      staticNetwork: true,
    });

    // Extended ABI for events
    const ABI = [
      ...ERC721_ABI,
      'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)',
    ];

    const contract = new ethers.Contract(contractAddress, ABI, provider);

    // Get Transfer events
    const currentBlock = await provider.getBlockNumber();
    const blocksPerDayMap: Record<'ethereum' | 'kaia' | 'terra' | 'zora', number> = {
      ethereum: 7200,
      kaia: 86400,
      terra: 7200,
      zora: 7200,
    };
    const blocksPerDay = blocksPerDayMap[blockchain];
    // Limit to last 365 days or reasonable amount to avoid timeout
    const fromBlock = Math.max(0, currentBlock - blocksPerDay * 365);

    const transferFilter = contract.filters.Transfer(null, null, tokenId);
    const events = await contract.queryFilter(transferFilter, fromBlock, currentBlock);

    // Sort events by block number (oldest first)
    const sortedEvents = events.sort((a, b) => (a.blockNumber || 0) - (b.blockNumber || 0));

    const transactions: Transaction[] = [];

    // Process events (reverse order for newest first in UI, but we process loop normally)
    for (const event of sortedEvents) {
      if ('args' in event && event.args) {
        const eventLog = event as EventLog;
        const from = eventLog.args.from || '0x0000000000000000000000000000000000000000';
        const to = eventLog.args.to || '0x0000000000000000000000000000000000000000';

        // Get block timestamp
        let timeStr = 'Unknown';
        if (event.blockNumber) {
          try {
            const block = await provider.getBlock(event.blockNumber);
            if (block && block.timestamp) {
              const now = Math.floor(Date.now() / 1000);
              const diff = now - block.timestamp;
              const days = Math.floor(diff / 86400);
              const hours = Math.floor((diff % 86400) / 3600);
              const minutes = Math.floor((diff % 3600) / 60);

              if (days > 0) {
                timeStr = `${days}d ago`;
              } else if (hours > 0) {
                timeStr = `${hours}h ago`;
              } else if (minutes > 0) {
                timeStr = `${minutes}m ago`;
              } else {
                timeStr = 'Just now';
              }
            }
          } catch (e) {
            // Ignore block fetch errors
          }
        }

        // Determine transaction type
        let txType: 'mint' | 'transfer' | 'sale' = 'transfer';
        if (from === '0x0000000000000000000000000000000000000000') {
          txType = 'mint';
        }

        transactions.push({
          type: txType,
          from: from,
          to: to,
          time: timeStr,
          txHash: event.transactionHash || '',
          price: 0, // Would need marketplace data
          blockNumber: event.blockNumber
        });
      }
    }

    // 성공 시 실패 기록 제거 (다음에 다시 시도 가능)
    failedNFTTransactionHistoryCalls.delete(cacheKey);
    
    return transactions.reverse(); // Newest first
  } catch (error) {
    // 실패 시 실패 기록에 추가 (1시간 동안 재호출하지 않음)
    failedNFTTransactionHistoryCalls.set(cacheKey, Date.now());
    return [];
  }
}

// Estimate ERC1155 total supply by checking TransferSingle events and uri() calls
async function estimateERC1155Supply(
  contractAddress: string,
  provider: ethers.Provider,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora',
): Promise<number> {
  try {
    // Kaia 네트워크에서는 KIP-37/KIP-1155를 사용하지만, 인터페이스는 동일하므로 ERC1155_ABI 사용 가능
    const multiTokenABI = blockchain === 'kaia' ? KIP37_ABI : ERC1155_ABI;
    const contract = new ethers.Contract(contractAddress, multiTokenABI, provider);
    
    // Method 1: Check TransferSingle events to find minted token IDs
    try {
      const currentBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - 500000); // Check last 500k blocks
      
      const transferSingleFilter = contract.filters.TransferSingle();
      const events = await Promise.race([
        contract.queryFilter(transferSingleFilter, fromBlock, currentBlock),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 15000))
      ]) as any[];
      
      const mintedTokenIds = new Set<string>();
      events.forEach(event => {
        if ('args' in event && event.args && typeof event.args === 'object' && 'id' in event.args) {
          const tokenId = event.args.id;
          if (tokenId !== undefined && tokenId !== null) {
            mintedTokenIds.add(String(tokenId));
          }
        }
      });
      
      if (mintedTokenIds.size > 0) {
        // Return the actual count of unique token IDs found
        return mintedTokenIds.size;
      }
    } catch (e) {
      // Events method failed, try direct uri() calls
    }
    
    // Method 2: Try calling uri() for a range of token IDs to find existing ones
    // Start with a small range first (0-20) to find all existing tokens
    const existingTokenIds = new Set<number>();
    
    // First, check token IDs 0-20 (most collections start from 0 or 1)
    for (let tokenId = 0; tokenId <= 20; tokenId++) {
      try {
        const uri = await Promise.race([
          contract.uri(tokenId),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
        ]) as string;
        
        if (uri && uri.trim() !== '' && uri !== 'null' && uri !== 'undefined') {
          existingTokenIds.add(tokenId);
        }
      } catch {
        // Token doesn't exist or revert, continue
        continue;
      }
    }
    
    // If we found tokens, return the actual count
    if (existingTokenIds.size > 0) {
      return existingTokenIds.size;
    }
    
    // If no tokens found in 0-20, try larger ranges (but this is less common)
    const checkRanges = [
      [21, 100],    // 21-100
      [100, 1000],  // 100-1000
      [1000, 10000], // 1000-10000
    ];
    
    for (const [start, end] of checkRanges) {
      // Check up to 20 tokens per range for performance
      const checkCount = Math.min(20, end - start + 1);
      for (let i = 0; i < checkCount; i++) {
        const tokenId = start + i;
        if (tokenId > end) break;
        
        try {
          const uri = await Promise.race([
            contract.uri(tokenId),
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
          ]) as string;
          
          if (uri && uri.trim() !== '' && uri !== 'null' && uri !== 'undefined') {
            existingTokenIds.add(tokenId);
          }
        } catch {
          // Token doesn't exist or revert
          continue;
        }
      }
      
      // If we found tokens in this range, check a bit more to ensure we got all
      if (existingTokenIds.size > 0 && checkCount < (end - start + 1)) {
        // Found some tokens, but didn't check all in range
        // For now, return what we found (conservative estimate)
        break;
      }
    }
    
    // Return the actual count of found tokens
    if (existingTokenIds.size > 0) {
      return existingTokenIds.size;
    }
    
    // If nothing found, return 0 (contract might be empty or not yet minted)
    return 0;
  } catch (error) {
    // All methods failed
    return 0;
  }
}

