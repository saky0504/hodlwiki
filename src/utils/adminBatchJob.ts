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
        console.log(`Starting batch sync for contract: ${contractAddress} on ${blockchain}`);

    try {
        // 1. Get total supply
        const contractData = await fetchContractData(contractAddress, blockchain);
        const totalSupply = contractData.totalSupply;

        if (totalSupply === 0) {
            console.warn('Total supply is 0 or could not be fetched. Aborting sync.');
            return { success: false, message: 'Total supply is 0' };
        }

        console.log(`Total supply: ${totalSupply}. Starting fetch...`);

        // 2. Batch process
        const BATCH_SIZE = 50; // Process 50 NFTs at a time
        const totalBatches = Math.ceil(totalSupply / BATCH_SIZE);
        let processedCount = 0;
        let successCount = 0;

        for (let i = 0; i < totalBatches; i++) {
            const startTokenId = i * BATCH_SIZE;
            // Adjust endTokenId to not exceed totalSupply
            // Assuming token IDs start from 0 or 1. Let's assume 0-indexed for now, or handle both.
            // Many collections start at 0, some at 1. We'll try fetching 0 to totalSupply-1

            const batchPromises = [];
            for (let j = 0; j < BATCH_SIZE; j++) {
                const tokenId = startTokenId + j;
                if (tokenId >= totalSupply) break;

                batchPromises.push(fetchNFTMetadata(contractAddress, String(tokenId), blockchain).then(metadata => ({ tokenId: String(tokenId), metadata })));
            }

            const results = await Promise.all(batchPromises);

            // Filter successful fetches
            const validResults = results.filter(r => r.metadata !== null);

            if (validResults.length > 0) {
                // Prepare data for Supabase upsert
                const upsertData = validResults.map(r => ({
                    contract_address: contractAddress,
                    token_id: r.tokenId,
                    name: r.metadata!.name || `${contractData.name} #${r.tokenId}`,
                    description: r.metadata!.description || '',
                    image: r.metadata!.image || '',
                    metadata: r.metadata,
                    updated_at: new Date().toISOString(),
                }));

                // 3. Upsert to Supabase
                const { error } = await supabaseAdmin
                    .from('nfts')
                    .upsert(upsertData, { onConflict: 'contract_address,token_id' });

                if (error) {
                    console.error(`Error upserting batch ${i}:`, error);
                } else {
                    successCount += validResults.length;
                    console.log(`Batch ${i + 1}/${totalBatches} saved. (${validResults.length} NFTs)`);
                }
            }

            processedCount += batchPromises.length;

            // Rate limiting delay
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        console.log(`Sync complete. Processed: ${processedCount}, Saved: ${successCount}`);
        return { success: true, processed: processedCount, saved: successCount };

    } catch (error) {
        console.error('Batch sync failed:', error);
        return { success: false, error };
    }
}
