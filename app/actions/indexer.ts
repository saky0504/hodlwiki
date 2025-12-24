'use server';

import { ethers } from 'ethers';
import { supabaseAdmin } from '@/lib/supabase/admin';
import fetch from 'node-fetch';
import https from 'https';
import { getIPFSMetadata, getIPFSImageUrl } from '@/utils/ipfsCDN';

// Kaia RPC endpoint (use same as contractUtils)
const KAIA_RPC_URL = 'https://public-en.node.kaia.io';

// ERC-721 ABI (extended to include baseURI, contractURI, totalSupply, owner)
const ERC721_ABI = [
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function baseURI() view returns (string)',
  'function contractURI() view returns (string)',
  'function totalSupply() view returns (uint256)',
  'function owner() view returns (address)',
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
 * Fetch tokenURI from contract
 */
async function fetchTokenURI(
  contractAddress: string,
  tokenId: number,
  rpcUrl: string
): Promise<string | null> {
  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl, undefined, {
      staticNetwork: true,
    });
    
    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);
    
    // Try tokenURI (ERC-721)
    try {
      const tokenURI = await Promise.race([
        contract.tokenURI(tokenId),
        new Promise<string>((_, reject) => setTimeout(() => reject(new Error('timeout')), 10000))
      ]) as string;
      
      if (tokenURI && tokenURI.trim() !== '' && tokenURI !== 'null') {
        return tokenURI;
      }
    } catch {
      // tokenURI failed, might be ERC-1155
    }
    
    return null;
  } catch (error) {
    console.error(`Error fetching tokenURI for token ${tokenId}:`, error);
    return null;
  }
}

/**
 * Fetch metadata from tokenURI (separate function to avoid RPC calls)
 */
async function fetchNFTMetadataFromURI(
  contractAddress: string,
  tokenId: number,
  tokenURI: string
): Promise<{ name: string; description?: string; imageUrl: string; metadata: NFTMetadata } | null> {
  try {
    // Extract IPFS hash if present
    const ipfsHash = extractIPFSHash(tokenURI);
    let metadata: NFTMetadata | null = null;

    // Try IPFS CDN first if it's IPFS
    if (ipfsHash || tokenURI.includes('ipfs://') || tokenURI.includes('/ipfs/')) {
      try {
        metadata = await getIPFSMetadata(tokenURI, { timeout: 15000, useCache: true });
        if (metadata) {
          console.log(`✅ Token ${tokenId}: Metadata from IPFS CDN`);
        }
      } catch (error) {
        console.error(`IPFS CDN failed for token ${tokenId}:`, error);
      }
    }

    // If not IPFS or IPFS failed, try HTTP fetch
    if (!metadata && (tokenURI.startsWith('http://') || tokenURI.startsWith('https://'))) {
      try {
        const response = await fetch(tokenURI, {
          headers: { 'Accept': 'application/json' },
          timeout: 30000,
          agent: tokenURI.startsWith('https://') ? new https.Agent({ rejectUnauthorized: false }) : undefined,
        } as any);
        
        if (response.ok) {
          metadata = await response.json() as NFTMetadata;
          console.log(`✅ Token ${tokenId}: Metadata from HTTP`);
        } else {
          console.error(`HTTP ${response.status} for token ${tokenId}`);
        }
      } catch (error) {
        console.error(`HTTP fetch failed for token ${tokenId}:`, error);
      }
    }

    if (!metadata || typeof metadata !== 'object') {
      return null;
    }

    // Resolve image URL using IPFS CDN
    let imageUrl = metadata.image || '';
    if (imageUrl && (imageUrl.includes('ipfs://') || imageUrl.includes('/ipfs/'))) {
      try {
        const cdnUrl = await getIPFSImageUrl(imageUrl, { timeout: 10000, useCache: true });
        if (cdnUrl) {
          imageUrl = cdnUrl;
        }
      } catch (error) {
        imageUrl = resolveIPFS(imageUrl);
      }
    } else if (imageUrl && !imageUrl.startsWith('http')) {
      imageUrl = resolveIPFS(imageUrl);
    }

    // Extract name and description
    const name = metadata.name || `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)} #${tokenId}`;
    const description = metadata.description;

    return {
      name,
      description,
      imageUrl,
      metadata,
    };
  } catch (error) {
    console.error(`Error fetching metadata for token ${tokenId}:`, error);
    return null;
  }
}

/**
 * Fetch and parse NFT metadata (Node.js compatible version)
 */
async function fetchNFTMetadata(
  contractAddress: string,
  tokenId: number,
  rpcUrl: string
): Promise<{ name: string; description?: string; imageUrl: string; metadata: NFTMetadata } | null> {
  try {
    // 1. Fetch tokenURI from contract
    const tokenURI = await fetchTokenURI(contractAddress, tokenId, rpcUrl);
    if (!tokenURI) {
      return null;
    }

    // 2. Extract IPFS hash if present
    const ipfsHash = extractIPFSHash(tokenURI);
    let metadata: NFTMetadata | null = null;

    // 3. Try IPFS CDN first if it's IPFS
    if (ipfsHash || tokenURI.includes('ipfs://') || tokenURI.includes('/ipfs/')) {
      try {
        metadata = await getIPFSMetadata(tokenURI, { timeout: 15000, useCache: true });
        if (metadata) {
          console.log(`✅ Token ${tokenId}: Metadata from IPFS CDN`);
        }
      } catch (error) {
        console.error(`IPFS CDN failed for token ${tokenId}:`, error);
      }
    }

    // 4. If not IPFS or IPFS failed, try HTTP fetch
    if (!metadata && (tokenURI.startsWith('http://') || tokenURI.startsWith('https://'))) {
      try {
        const response = await fetch(tokenURI, {
          headers: { 'Accept': 'application/json' },
          timeout: 30000,
          agent: tokenURI.startsWith('https://') ? new https.Agent({ rejectUnauthorized: false }) : undefined,
        } as any);
        
        if (response.ok) {
          metadata = await response.json() as NFTMetadata;
          console.log(`✅ Token ${tokenId}: Metadata from HTTP`);
        } else {
          console.error(`HTTP ${response.status} for token ${tokenId}`);
        }
      } catch (error) {
        console.error(`HTTP fetch failed for token ${tokenId}:`, error);
      }
    }

    if (!metadata || typeof metadata !== 'object') {
      return null;
    }

    // 5. Resolve image URL using IPFS CDN
    let imageUrl = metadata.image || '';
    if (imageUrl && (imageUrl.includes('ipfs://') || imageUrl.includes('/ipfs/'))) {
      try {
        const cdnUrl = await getIPFSImageUrl(imageUrl, { timeout: 10000, useCache: true });
        if (cdnUrl) {
          imageUrl = cdnUrl;
        }
      } catch (error) {
        // Fallback to direct resolution
        imageUrl = resolveIPFS(imageUrl);
      }
    } else if (imageUrl && !imageUrl.startsWith('http')) {
      imageUrl = resolveIPFS(imageUrl);
    }

    // 6. Extract name and description
    const name = metadata.name || `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)} #${tokenId}`;
    const description = metadata.description;

    return {
      name,
      description,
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
    const BATCH_SIZE = 3; // Smaller batch to avoid rate limits
    const totalBatches = Math.ceil(totalCount / BATCH_SIZE);

    console.log(`Starting mirroring: ${contractAddress} (tokens ${startId}-${endId})`);

    // Create provider with static network to skip detection (same as contractUtils)
    const provider = new ethers.JsonRpcProvider(KAIA_RPC_URL, undefined, {
      staticNetwork: true,
    });
    
    // Wait for provider to be ready
    await new Promise(resolve => setTimeout(resolve, 2000));

    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);

    // ------------------------------
    // 1) 컬렉션 레벨 정보 수집
    // ------------------------------

    // 1-1) totalSupply (아이템 개수)
    let totalSupply = 0;
    try {
      const supply = await contract.totalSupply();
      totalSupply = Number(supply);
      console.log(`📦 totalSupply (on-chain): ${totalSupply}`);
    } catch (e: any) {
      console.log(`⚠️ totalSupply() not available or failed: ${e?.message || String(e)}`);
    }

    // 1-2) contract owner (제작자 후보)
    let contractOwner: string | null = null;
    try {
      // 일부 컨트랙트만 owner()를 구현함
      const ownerFn = (contract as any).owner;
      if (typeof ownerFn === 'function') {
        contractOwner = await ownerFn();
        console.log(`👤 Contract owner (creator candidate): ${contractOwner}`);
      } else {
        console.log('⚠️ owner() function not available on this contract');
      }
    } catch (e: any) {
      console.log(`⚠️ owner() call failed: ${e?.message || String(e)}`);
    }

    // 1-3) baseURI / contractURI 기반 IPFS 힌트
    let baseURI: string | null = null;
    let contractURI: string | null = null;
    let royaltyRecipient: string | null = null;
    
    try {
      console.log('🔍 Checking baseURI...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      baseURI = await contract.baseURI().catch(() => null);
      if (baseURI && baseURI.trim() !== '' && baseURI !== 'null' && baseURI !== 'undefined') {
        console.log(`✅ baseURI found: ${baseURI}`);
        const ipfsHash = extractIPFSHash(baseURI);
        if (ipfsHash) {
          console.log(`✅ IPFS hash from baseURI: ${ipfsHash}`);
          console.log(`🔗 IPFS metadata URL: ipfs://${ipfsHash}`);
        } else {
          console.log('⚠️ No IPFS hash in baseURI');
        }
      } else {
        console.log('⚠️ baseURI is empty or null');
      }
    } catch (e: any) {
      const errorMsg = e?.message || String(e);
      if (errorMsg.includes('revert') || errorMsg.includes('execution reverted')) {
        console.log('⚠️ baseURI function not available (contract may not have this function)');
      } else {
        console.log(`⚠️ baseURI error: ${errorMsg}`);
      }
    }
    
    try {
      console.log('🔍 Checking contractURI...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      contractURI = await contract.contractURI().catch(() => null);
      if (contractURI) {
        console.log(`✅ contractURI found: ${contractURI}`);
        
        // Check if it's base64 encoded data URI
        if (contractURI.startsWith('data:application/json;base64,')) {
          try {
            const base64Data = contractURI.replace('data:application/json;base64,', '');
            const decoded = Buffer.from(base64Data, 'base64').toString('utf-8');
            const contractData = JSON.parse(decoded);
            console.log('📋 Contract data (decoded from contractURI):', contractData);
            
            // OpenSea-style metadata: image, seller_fee_basis_points, fee_recipient 등
            if (contractData.image) {
              const ipfsHash = extractIPFSHash(contractData.image);
              if (ipfsHash) {
                console.log(`✅ IPFS hash from contract data image: ${ipfsHash}`);
              }
            }

            if (contractData.fee_recipient) {
              royaltyRecipient = String(contractData.fee_recipient);
              console.log(`💰 Royalty recipient (creator candidate): ${royaltyRecipient}`);
            }
          } catch (e: any) {
            console.log(`⚠️ Failed to decode contractURI: ${e?.message || String(e)}`);
          }
        } else {
          const ipfsHash = extractIPFSHash(contractURI);
          if (ipfsHash) {
            console.log(`✅ IPFS hash from contractURI: ${ipfsHash}`);
          }
        }
      }
    } catch (e: any) {
      console.log(`⚠️ contractURI not available: ${e?.message || 'N/A'}`);
    }

    // 컬렉션 레벨 요약 로그
    console.log('📊 Collection summary (from contract):', {
      contract: contractAddress,
      totalSupply,
      owner: contractOwner,
      royaltyRecipient,
      hasBaseURI: !!baseURI,
      hasContractURI: !!contractURI,
    });

    // IPFS / HTTP tokenURI 통계
    let tokenWithIpfsURI = 0;
    let tokenWithHttpURI = 0;

    // Process in batches
    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      const batchStart = startId + batchIndex * BATCH_SIZE;
      const batchEnd = Math.min(batchStart + BATCH_SIZE - 1, endId);

      // Fetch metadata sequentially to avoid RPC rate limits
      const batchResults = [];
      
      for (let tokenId = batchStart; tokenId <= batchEnd; tokenId++) {
        try {
          let tokenURI: string | null = null;
          
          // Wait before each request to avoid rate limits (5초 대기)
          await new Promise(resolve => setTimeout(resolve, 5000));
          
          try {
            tokenURI = await contract.tokenURI(tokenId);
            if (tokenURI && tokenURI.trim() !== '' && tokenURI !== 'null' && tokenURI !== 'undefined') {
              console.log(`✅ Token ${tokenId} URI: ${tokenURI}`);
              
              // If tokenURI is relative and baseURI exists, combine them
              if (baseURI && !tokenURI.startsWith('http') && !tokenURI.startsWith('ipfs://')) {
                const combinedURI = baseURI.endsWith('/') 
                  ? `${baseURI}${tokenURI}` 
                  : `${baseURI}/${tokenURI}`;
                console.log(`🔗 Combined URI: ${combinedURI}`);
                tokenURI = combinedURI;
              }

              // tokenURI 패턴 통계
              if (tokenURI.includes('ipfs://') || tokenURI.includes('/ipfs/')) {
                tokenWithIpfsURI++;
              } else if (tokenURI.startsWith('http://') || tokenURI.startsWith('https://')) {
                tokenWithHttpURI++;
              }
            } else {
              console.log(`⚠️ Token ${tokenId}: Empty tokenURI`);
              tokenURI = null;
            }
          } catch (e: any) {
            const errorMsg = e?.message || String(e);
            if (errorMsg.includes('revert') || errorMsg.includes('execution reverted')) {
              console.log(`⚠️ Token ${tokenId}: Does not exist`);
            } else if (errorMsg.includes('429') || errorMsg.includes('rate limit')) {
              console.log(`⏳ Token ${tokenId}: Rate limited, waiting 10 seconds...`);
              await new Promise(resolve => setTimeout(resolve, 10000));
              // Retry once
              try {
                tokenURI = await contract.tokenURI(tokenId);
                if (tokenURI && tokenURI.trim() !== '' && tokenURI !== 'null' && tokenURI !== 'undefined') {
                  console.log(`✅ Token ${tokenId} URI (retry): ${tokenURI}`);
                } else {
                  tokenURI = null;
                }
              } catch (e2: any) {
                tokenURI = null;
              }
            } else {
              console.error(`❌ Token ${tokenId} error:`, errorMsg);
              tokenURI = null;
            }
          }

          if (!tokenURI) {
            batchResults.push({ tokenId, result: null });
            // Wait before next token
            await new Promise(resolve => setTimeout(resolve, 2000));
            continue;
          }

          // Fetch metadata from tokenURI
          const result = await fetchNFTMetadataFromURI(contractAddress, tokenId, tokenURI);
          if (result) {
            console.log(`✅ Token ${tokenId}: ${result.name}`);
          }
          batchResults.push({ tokenId, result });
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          console.error(`Token ${tokenId} error:`, errorMsg);
          batchResults.push({ tokenId, result: null, error: errorMsg });
        }
        // Rate limiting: wait 3 seconds between requests
        if (tokenId < batchEnd) {
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }

      // Prepare upsert data
      const upsertData = [];
      for (const { tokenId, result, error } of batchResults) {
        processed++;

        if (error) {
          errors.push(`Token ${tokenId}: ${error}`);
          continue;
        }

        if (!result) {
          // 메타데이터가 없어도 기본 정보로 저장
          console.log(`Token ${tokenId}: No metadata, saving with default info`);
          upsertData.push({
            contract_address: contractAddress.toLowerCase(),
            token_id: String(tokenId),
            name: `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)} #${tokenId}`,
            description: null,
            image: '',
            metadata: null,
          });
          saved++;
          continue;
        }

        upsertData.push({
          contract_address: contractAddress.toLowerCase(), // Normalize to lowercase
          token_id: String(tokenId), // token_id는 TEXT 타입이므로 문자열로 변환
          name: result.name,
          description: result.description || null,
          image: result.imageUrl, // 스키마의 image 필드와 일치
          metadata: result.metadata,
          // updated_at은 트리거로 자동 업데이트되므로 제거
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

