#!/usr/bin/env tsx
/**
 * NFT 미러링 배치 작업 스크립트
 * 
 * 사용법:
 *   npx tsx scripts/mirror-nfts.ts <contract-address> [blockchain]
 * 
 * 예시:
 *   npx tsx scripts/mirror-nfts.ts 0xbcafe3dca875b3b67a722ab73e971e0c73d14c34 kaia
 *   npx tsx scripts/mirror-nfts.ts 0x1234... ethereum
 */

import { batchSyncNFTs } from '../src/utils/adminBatchJob';

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error('❌ Usage: npx tsx scripts/mirror-nfts.ts <contract-address> [blockchain]');
    console.error('   blockchain: ethereum | kaia | terra | zora (default: ethereum)');
    process.exit(1);
  }

  const contractAddress = args[0];
  const blockchain = (args[1] as 'ethereum' | 'kaia' | 'terra' | 'zora') || 'ethereum';

  // 컨트랙트 주소 유효성 검사
  if (!contractAddress.startsWith('0x') || contractAddress.length !== 42) {
    console.error('❌ Invalid contract address. Must be a 42-character hex string starting with 0x.');
    process.exit(1);
  }

  // 블록체인 유효성 검사
  const validBlockchains = ['ethereum', 'kaia', 'terra', 'zora'];
  if (!validBlockchains.includes(blockchain)) {
    console.error(`❌ Invalid blockchain. Must be one of: ${validBlockchains.join(', ')}`);
    process.exit(1);
  }

  // 환경 변수 확인
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Missing environment variables:');
    console.error('   SUPABASE_URL');
    console.error('   SUPABASE_SERVICE_ROLE_KEY');
    console.error('');
    console.error('Set them in your environment or create a .env file in the project root.');
    process.exit(1);
  }

  console.log('🚀 Starting NFT mirroring...');
  console.log(`   Contract: ${contractAddress}`);
  console.log(`   Blockchain: ${blockchain}`);
  console.log('');

  try {
    const result = await batchSyncNFTs(contractAddress, blockchain);

    if (result.success) {
      console.log('');
      console.log('✅ Mirroring completed successfully!');
      console.log(`   Processed: ${result.processed}`);
      console.log(`   Saved: ${result.saved}`);
      process.exit(0);
    } else {
      console.error('');
      console.error('❌ Mirroring failed:', result.message || result.error);
      process.exit(1);
    }
  } catch (error) {
    console.error('');
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  }
}

main();

