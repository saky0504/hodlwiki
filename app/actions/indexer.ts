'use server';

import { ethers } from 'ethers';
import { supabaseAdmin } from '@/lib/supabase/admin';

// Kaia RPC endpoint
const KAIA_RPC_URL = 'https://public-en.node.kaia.io';

// ERC-721 ABI (minimal interface for tokenURI)
const ERC721_ABI = [
  'function tokenURI(uint256 tokenId) view returns (string)',
];

// IPFS Gateway (fast gateway first)
const IPFS_GATEWAYS = [
  'https://gateway.pinata.cloud/ipfs/',
  'https://cloudflare-ipfs.com/ipfs/',
  'https://4everland.io/ipfs/',
  'https://dweb.link/ipfs/',
  'https://ipfs.io/ipfs/',
];

interface NFTMetadata {
  name?: string;
  image?: string;
  description?: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
  [key: string]: any;
}

/**
 * Resolve IPFS URL to HTTP gateway URL
 */
function resolveIPFS(url: string): string {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;

  // Extract IPFS hash
  let ipfsHash = url.replace('ipfs://', '').replace(/^ipfs\//, '');
  
  // Extract from HTTP URLs containing IPFS hash
  if (!ipfsHash && url.includes('/ipfs/')) {
    const match = url.match(/\/ipfs\/([^/?]+)/);
    if (match) ipfsHash = match[1];
  }

  if (!ipfsHash) return url;

  // Use fastest gateway
  return `https://gateway.pinata.cloud/ipfs/${ipfsHash}`;
}

/**
 * Fetch metadata from IPFS using multiple gateways (fallback)
 */
async function fetchFromIPFSGateways(hash: string): Promise<NFTMetadata | null> {
  if (!hash || typeof hash !== 'string' || hash.trim() === '') {
    return null;
  }

  for (const gateway of IPFS_GATEWAYS) {
    try {
      const url = `${gateway}${hash}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data && typeof data === 'object') {
          return data;
        }
      }
    } catch (error) {
      // Continue to next gateway
      continue;
    }
  }

  return null;
}

/**
 * Extract IPFS hash from various URL formats
 */
function extractIPFSHash(url: string): string | null {
  if (!url || typeof url !== 'string') return null;

  const cleanUrl = url.split('?')[0].split('#')[0];

  // ipfs://Qm... format
  if (cleanUrl.startsWith('ipfs://')) {
    return cleanUrl.replace('ipfs://', '').replace(/^ipfs\//, '');
  }

  // HTTP URL with /ipfs/ path
  const match = cleanUrl.match(/\/ipfs\/([^/?]+)/);
  if (match) return match[1];

  // Direct hash (CIDv0 or CIDv1)
  if (/^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(cleanUrl) || /^b[a-z2-7]{56,}$/.test(cleanUrl)) {
    return cleanUrl;
  }

  return null;
}

/**
 * Fetch token URI from smart contract
 */
async function fetchTokenURI(
  contractAddress: string,
  tokenId: number,
  rpcUrl: string
): Promise<string | null> {
  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);
    const tokenURI = await contract.tokenURI(tokenId);
    return tokenURI || null;
  } catch (error) {
    console.error(`Error fetching tokenURI for token ${tokenId}:`, error);
    return null;
  }
}

/**
 * Fetch and parse NFT metadata
 */
async function fetchNFTMetadata(
  contractAddress: string,
  tokenId: number,
  rpcUrl: string
): Promise<{ name: string; imageUrl: string; metadata: NFTMetadata } | null> {
  try {
    // 1. Fetch tokenURI from contract
    const tokenURI = await fetchTokenURI(contractAddress, tokenId, rpcUrl);
    if (!tokenURI) {
      return null;
    }

    // 2. Resolve IPFS URL
    const resolvedURI = resolveIPFS(tokenURI);
    if (!resolvedURI) {
      return null;
    }

    // 3. Fetch JSON metadata
    let metadata: NFTMetadata | null = null;

    // Try direct fetch first
    try {
      const response = await fetch(resolvedURI, {
        headers: { 'Accept': 'application/json' },
      });
      if (response.ok) {
        metadata = await response.json();
      }
    } catch (error) {
      // If direct fetch fails, try IPFS gateways
      const ipfsHash = extractIPFSHash(tokenURI);
      if (ipfsHash) {
        metadata = await fetchFromIPFSGateways(ipfsHash);
      }
    }

    if (!metadata || typeof metadata !== 'object') {
      return null;
    }

    // 4. Resolve image URL (if it's IPFS)
    let imageUrl = metadata.image || '';
    if (imageUrl) {
      imageUrl = resolveIPFS(imageUrl);
    }

    // 5. Extract name
    const name = metadata.name || `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)} #${tokenId}`;

    return {
      name,
      imageUrl,
      metadata,
    };
  } catch (error) {
    console.error(`Error fetching metadata for token ${tokenId}:`, error);
    return null;
  }
}

/**
 * Mirror NFT collection to Supabase
 * 
 * @param contractAddress - NFT contract address
 * @param startId - Starting token ID (inclusive)
 * @param endId - Ending token ID (inclusive)
 * @returns Result object with success status and counts
 */
export async function mirrorCollection(
  contractAddress: string,
  startId: number,
  endId: number
): Promise<{ success: boolean; processed: number; saved: number; errors: string[] }> {
  const errors: string[] = [];
  let processed = 0;
  let saved = 0;

  try {
    // Validate inputs
    if (!contractAddress || !contractAddress.startsWith('0x') || contractAddress.length !== 42) {
      throw new Error('Invalid contract address');
    }

    if (startId < 0 || endId < startId) {
      throw new Error('Invalid token ID range');
    }

    const totalCount = endId - startId + 1;
    const BATCH_SIZE = 5; // Process 5 items at a time to avoid rate limits
    const totalBatches = Math.ceil(totalCount / BATCH_SIZE);

    console.log(`Starting mirroring: ${contractAddress} (tokens ${startId}-${endId})`);

    // Process in batches
    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      const batchStart = startId + batchIndex * BATCH_SIZE;
      const batchEnd = Math.min(batchStart + BATCH_SIZE - 1, endId);

      // Fetch metadata for this batch in parallel
      const batchPromises = [];
      for (let tokenId = batchStart; tokenId <= batchEnd; tokenId++) {
        batchPromises.push(
          fetchNFTMetadata(contractAddress, tokenId, KAIA_RPC_URL)
            .then((result) => ({ tokenId, result }))
            .catch((error) => ({ tokenId, result: null, error: String(error) }))
        );
      }

      const batchResults = await Promise.all(batchPromises);

      // Prepare upsert data
      const upsertData = [];
      for (const { tokenId, result, error } of batchResults) {
        processed++;

        if (error) {
          errors.push(`Token ${tokenId}: ${error}`);
          continue;
        }

        if (!result) {
          errors.push(`Token ${tokenId}: Failed to fetch metadata`);
          continue;
        }

        upsertData.push({
          contract_address: contractAddress.toLowerCase(), // Normalize to lowercase
          token_id: tokenId,
          name: result.name,
          image_url: result.imageUrl,
          metadata: result.metadata,
          last_updated: new Date().toISOString(),
        });
      }

      // Upsert to Supabase
      if (upsertData.length > 0) {
        const { error: upsertError } = await supabaseAdmin
          .from('nfts')
          .upsert(upsertData, {
            onConflict: 'contract_address,token_id',
          });

        if (upsertError) {
          errors.push(`Batch ${batchIndex + 1} upsert error: ${upsertError.message}`);
        } else {
          saved += upsertData.length;
          console.log(`Batch ${batchIndex + 1}/${totalBatches} saved (${upsertData.length} NFTs)`);
        }
      }

      // Rate limiting: wait between batches
      if (batchIndex < totalBatches - 1) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    console.log(`Mirroring complete: ${saved}/${processed} saved`);

    return {
      success: saved > 0,
      processed,
      saved,
      errors: errors.slice(0, 10), // Limit errors to first 10
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Mirroring failed:', errorMessage);
    return {
      success: false,
      processed,
      saved,
      errors: [errorMessage, ...errors],
    };
  }
}

