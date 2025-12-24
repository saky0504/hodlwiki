#!/usr/bin/env tsx
import 'dotenv/config';
import { fetchContractData } from '../src/utils/contractUtils';

const address = process.argv[2];
const chain = (process.argv[3] as any) || 'kaia';

if (!address) {
  console.log('Usage: npx tsx scripts/test-name.ts <address> [chain]');
  console.log('');
  console.log('예시:');
  console.log('  npx tsx scripts/test-name.ts 0x46dbdc7965cf3cd2257c054feab941a05ff46488 kaia');
  console.log('  npx tsx scripts/test-name.ts 0x60e4d786628fea6478f785a6d7e704777c86a7c6 kaia');
  process.exit(1);
}

if (!address.startsWith('0x') || address.length !== 42) {
  console.error('❌ Invalid contract address');
  process.exit(1);
}

console.log(`🔍 Fetching contract data for ${address} on ${chain}...`);
console.log('');

try {
  const startTime = Date.now();
  const data = await fetchContractData(address, chain);
  const elapsed = Date.now() - startTime;
  
  console.log('✅ Result:');
  console.log(`   Name: ${data.name || '(empty or failed)'}`);
  console.log(`   Symbol: ${data.symbol || 'N/A'}`);
  console.log(`   Total Supply: ${data.totalSupply.toLocaleString()}`);
  console.log(`   Contract Type: ${data.contractType || 'unknown'}`);
  console.log(`   Time: ${elapsed}ms`);
  console.log('');
  
  if (data.name && data.name.trim() && !data.name.startsWith('0x') && !data.name.includes('...')) {
    console.log('✅ 프로젝트 이름을 성공적으로 가져왔습니다!');
  } else {
    console.log('⚠️  프로젝트 이름을 가져오지 못했습니다.');
    if (data.name) {
      console.log(`   받은 값: "${data.name}"`);
    }
  }
  
  if (data.totalSupply > 0) {
    console.log('✅ 아이템 수를 성공적으로 가져왔습니다!');
  } else {
    console.log('⚠️  아이템 수를 가져오지 못했습니다 (0 또는 함수 없음).');
  }
} catch (e: any) {
  console.error('❌ Error:', e.message);
  if (e.stack) {
    console.error('');
    console.error('Stack trace:');
    console.error(e.stack);
  }
  process.exit(1);
}

