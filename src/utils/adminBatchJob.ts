import { createClient } from '@supabase/supabase-js';
import { fetchNFTMetadata, fetchContractData } from './contractUtils';

/**
 * Admin batch job for syncing NFTs into Supabase.
 *
 * IMPORTANT:
 * - This file is intended to run in a server-side / Node.js environment only.
 * - It must NOT be imported from React components or any browser-executed code.
 * - Configure the following environment variables before running:
 *   - SUPABASE_URL
 *   - SUPABASE_SERVICE_ROLE_KEY
 */
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  // eslint-disable-next-line no-console
  console.error(
    '[adminBatchJob] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing. ' +
      'Set them in your server environment before running this script.',
  );
}

const supabaseAdmin = createClient(
  supabaseUrl ?? 'https://invalid.supabase.co',
  supabaseServiceRoleKey ?? 'invalid-key',
);

export async function batchSyncNFTs(
  contractAddress: string,
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora' = 'ethereum',
) {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
        if (process.env.NODE_ENV !== 'production') {
          console.log(`Starting batch sync for contract: ${contractAddress} on ${blockchain}`);
        }
  }

  try {
    // 1. Get total supply
    const contractData = await fetchContractData(contractAddress, blockchain);
    let totalSupply = contractData.totalSupply;

    // totalSupply가 0이면 실제 존재하는 토큰을 찾기 위해 점진적으로 시도
    if (totalSupply === 0) {
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.warn('Total supply is 0 or could not be fetched. Searching for existing tokens...');
      }
      
      // 작은 범위부터 시작해서 실제 존재하는 토큰 찾기
      let foundTokens = 0;
      let maxTokenId = -1;
      const checkRanges = [
        [0, 10],    // 0-10 먼저
        [10, 100],  // 10-100
        [100, 1000], // 100-1000
        [1000, 10000], // 1000-10000
      ];
      
      for (const [start, end] of checkRanges) {
        let foundInRange = false;
        // 각 범위에서 최대 20개만 체크 (성능 고려)
        const checkCount = Math.min(20, end - start + 1);
        for (let i = 0; i < checkCount; i++) {
          const tokenId = start + i;
          if (tokenId > end) break;
          
          try {
            const testMetadata = await fetchNFTMetadata(contractAddress, String(tokenId), blockchain);
            if (testMetadata) {
              foundTokens++;
              maxTokenId = Math.max(maxTokenId, tokenId);
              foundInRange = true;
            }
          } catch {
            // Continue to next token
          }
        }
        
        // 범위에서 하나도 못 찾았는데 이전에 찾은 토큰이 있으면 중단
        if (!foundInRange && foundTokens > 0) {
          break;
        }
        
        // 이미 충분히 찾았으면 중단
        if (foundTokens >= 10) {
          break;
        }
      }
      
      if (foundTokens > 0) {
        // 찾은 토큰이 있으면 그 범위로 설정 (여유있게 +50%)
        totalSupply = Math.max(maxTokenId + 1, Math.ceil(maxTokenId * 1.5));
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.log(`Found ${foundTokens} tokens, estimated totalSupply: ${totalSupply}`);
            }
      } else {
        // 토큰을 못 찾았어도 작은 범위(0-100)로 시도 (일부 컨트랙트는 메타데이터가 없을 수 있음)
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.warn('No tokens found via metadata check. Trying small range (0-100) anyway...');
        }
        totalSupply = 100; // 작은 범위로 시도
      }
    }

    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
          console.log(`Total supply: ${totalSupply}. Starting fetch...`);
    }

    // 2. Batch process
    const BATCH_SIZE = 20; // Process 20 NFTs at a time (reduced for better timeout handling)
    const totalBatches = Math.ceil(totalSupply / BATCH_SIZE);
    let processedCount = 0;
    let successCount = 0;
    
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.log(`Processing ${totalBatches} batches of ${BATCH_SIZE} NFTs each...`);
    }

    for (let i = 0; i < totalBatches; i++) {
      const startTokenId = i * BATCH_SIZE;

      const batchPromises: Array<Promise<{ tokenId: string; metadata: any | null }>> = [];
      for (let j = 0; j < BATCH_SIZE; j++) {
        const tokenId = startTokenId + j;
        if (tokenId >= totalSupply) break;

        batchPromises.push(
          fetchNFTMetadata(contractAddress, String(tokenId), blockchain).then((metadata) => ({
            tokenId: String(tokenId),
            metadata,
          })),
        );
      }

      const results = await Promise.all(batchPromises);

      // Filter successful fetches
      const validResults = results.filter((r) => r.metadata !== null);

      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.log(`Batch ${i + 1}/${totalBatches}: ${validResults.length} valid NFTs out of ${results.length} total`);
      }

      if (validResults.length > 0) {
        // Prepare data for Supabase upsert
        const upsertData = validResults.map((r) => ({
          contract_address: contractAddress.toLowerCase(), // Normalize to lowercase
          token_id: String(r.tokenId), // Ensure it's a string
          name: (r.metadata as any).name || `${contractData.name} #${r.tokenId}`,
          description: (r.metadata as any).description || null,
          image: (r.metadata as any).image || '',
          metadata: r.metadata,
        }));

        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.log(`Attempting to upsert ${upsertData.length} NFTs to Supabase...`);
        }

        // 3. Upsert to Supabase
        const { data, error } = await supabaseAdmin
          .from('nfts')
          .upsert(upsertData, { onConflict: 'contract_address,token_id' });

        if (error) {
          // eslint-disable-next-line no-console
                    if (process.env.NODE_ENV !== 'production') {
            console.error(`Error upserting batch ${i + 1}:`, error);
            console.error('Error details:', JSON.stringify(error, null, 2));
                    }
        } else {
          successCount += validResults.length;
          if (process.env.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.log(`✅ Batch ${i + 1}/${totalBatches} saved. (${validResults.length} NFTs)`);
          }
        }
      } else {
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.log(`⚠️ Batch ${i + 1}/${totalBatches}: No valid NFTs to save`);
        }
      }

      processedCount += batchPromises.length;

      // Rate limiting delay
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Increased delay to avoid rate limits
      
      // Progress update every 5 batches
      if ((i + 1) % 5 === 0 || i === totalBatches - 1) {
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.log(`Progress: ${i + 1}/${totalBatches} batches completed. Saved: ${successCount} NFTs so far...`);
        }
      }
    }

    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
        if (process.env.NODE_ENV !== 'production') {
          console.log(`Sync complete. Processed: ${processedCount}, Saved: ${successCount}`);
        }
    }

    return { success: true, processed: processedCount, saved: successCount };
  } catch (error) {
    // eslint-disable-next-line no-console
        if (process.env.NODE_ENV !== 'production') {
          console.error('Batch sync failed:', error);
        }
    return { success: false, error };
  }
}
