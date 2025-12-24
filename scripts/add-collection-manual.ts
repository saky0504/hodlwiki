#!/usr/bin/env tsx
/**
 * 컬렉션 정보를 수동으로 Supabase에 추가하는 스크립트
 * 
 * 사용법:
 *   npx tsx scripts/add-collection-manual.ts 0x60e4d786628fea6478f785a6d7e704777c86a7c6 kaia "Mutant Ape Yacht Club"
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import type { BlockchainType } from '../src/config/projectConfig';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('❌ Missing environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function addCollection() {
  const contractAddress = process.argv[2];
  const blockchain = (process.argv[3] as BlockchainType) || 'kaia';
  const name = process.argv[4] || contractAddress?.slice(0, 6) + '...' + contractAddress?.slice(-4);

  if (!contractAddress || !contractAddress.startsWith('0x') || contractAddress.length !== 42) {
    console.error('❌ Invalid contract address');
    console.log('Usage: npx tsx scripts/add-collection-manual.ts <contractAddress> <blockchain> <name>');
    process.exit(1);
  }

  console.log(`📝 Adding collection: ${contractAddress} (${blockchain})`);
  console.log(`   Name: ${name}`);

  try {
    const { data, error } = await supabase
      .from('collections')
      .upsert(
        {
          contract_address: contractAddress.toLowerCase(),
          blockchain: blockchain,
          name: name,
          symbol: null,
          total_supply: 0,
          image_url: null,
          description: null,
        },
        { onConflict: 'contract_address' }
      )
      .select();

    if (error) {
      console.error('❌ Error:', error.message);
      process.exit(1);
    }

    console.log('✅ Collection added successfully');
    console.log('   Data:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  }
}

addCollection();

