import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  console.error('VITE_SUPABASE_URL:', supabaseUrl ? 'exists' : 'missing');
  console.error('VITE_SUPABASE_ANON_KEY:', supabaseKey ? 'exists' : 'missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDuplicates(contractAddress: string) {
  const normalizedAddress = contractAddress.toLowerCase();
  
  console.log(`\nChecking for duplicate NFTs in contract: ${contractAddress}`);
  console.log(`Normalized address: ${normalizedAddress}\n`);
  
  // Get all NFTs for this contract
  const { data, error } = await supabase
    .from('nfts')
    .select('*')
    .eq('contract_address', normalizedAddress)
    .order('token_id', { ascending: true });
  
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  if (!data || data.length === 0) {
    console.log('No NFTs found');
    return;
  }
  
  console.log(`Total rows in database: ${data.length}`);
  
  // Check for duplicates by token_id
  const tokenIdMap = new Map<string, any[]>();
  data.forEach((nft) => {
    const tokenId = String(nft.token_id);
    if (!tokenIdMap.has(tokenId)) {
      tokenIdMap.set(tokenId, []);
    }
    tokenIdMap.get(tokenId)!.push(nft);
  });
  
  console.log(`\nUnique token IDs: ${tokenIdMap.size}`);
  
  // Find duplicates
  const duplicates: string[] = [];
  tokenIdMap.forEach((nfts, tokenId) => {
    if (nfts.length > 1) {
      duplicates.push(tokenId);
      console.log(`\n⚠️ Duplicate token_id: ${tokenId} (${nfts.length} entries)`);
      nfts.forEach((nft, index) => {
        console.log(`  ${index + 1}. ID: ${nft.id}, Name: ${nft.name || 'N/A'}, Image: ${nft.image ? 'Yes' : 'No'}`);
      });
    }
  });
  
  if (duplicates.length === 0) {
    console.log('\n✅ No duplicates found');
  } else {
    console.log(`\n⚠️ Found ${duplicates.length} duplicate token ID(s)`);
  }
  
  // Show all unique NFTs
  console.log(`\n📋 All NFTs:`);
  tokenIdMap.forEach((nfts, tokenId) => {
    const nft = nfts[0]; // Use first one if duplicates exist
    console.log(`  Token ID ${tokenId}: ${nft.name || 'N/A'}`);
  });
}

// Check the contract address
const contractAddress = '0xbcafe3dca875b3b67a722ab73e971e0c73d14c34';
checkDuplicates(contractAddress).catch(console.error);

