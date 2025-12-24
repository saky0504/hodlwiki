#!/usr/bin/env tsx
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing environment variables');
  console.error('   SUPABASE_URL:', supabaseUrl ? '✅' : '❌');
  console.error('   SUPABASE_KEY:', supabaseKey ? '✅' : '❌');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSupabaseData() {
  console.log('🔍 Supabase 데이터 확인 중...\n');

  // 1. nfts 테이블 확인
  console.log('📦 NFTs 테이블:');
  const { data: nfts, error: nftsError, count: nftsCount } = await supabase
    .from('nfts')
    .select('*', { count: 'exact', head: false })
    .limit(10);

  if (nftsError) {
    console.error('❌ NFTs 테이블 조회 실패:', nftsError.message);
  } else {
    console.log(`   총 개수: ${nftsCount || 0}`);
    if (nfts && nfts.length > 0) {
      console.log(`   샘플 데이터 (최대 10개):`);
      nfts.forEach((nft, idx) => {
        console.log(`   ${idx + 1}. ${nft.contract_address} #${nft.token_id} - ${nft.name || 'No name'}`);
      });
    } else {
      console.log('   데이터 없음');
    }
  }

  console.log('\n');

  // 2. 컨트랙트별 그룹화
  console.log('📊 컨트랙트별 NFT 개수:');
  const { data: contracts, error: contractsError } = await supabase
    .from('nfts')
    .select('contract_address')
    .limit(1000);

  if (contractsError) {
    console.error('❌ 컨트랙트 조회 실패:', contractsError.message);
  } else if (contracts) {
    const contractCounts = new Map<string, number>();
    contracts.forEach((nft) => {
      const addr = nft.contract_address.toLowerCase();
      contractCounts.set(addr, (contractCounts.get(addr) || 0) + 1);
    });

    console.log(`   총 ${contractCounts.size}개의 컨트랙트:`);
    Array.from(contractCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .forEach(([addr, count]) => {
        console.log(`   ${addr}: ${count}개`);
      });
  }

  console.log('\n');

  // 3. collections 테이블 확인 (있다면)
  console.log('📚 Collections 테이블:');
  const { data: collections, error: collectionsError, count: collectionsCount } = await supabase
    .from('collections')
    .select('*', { count: 'exact', head: false })
    .limit(10);

  if (collectionsError) {
    if (collectionsError.code === 'PGRST116') {
      console.log('   테이블이 존재하지 않음');
    } else {
      console.error('❌ Collections 테이블 조회 실패:', collectionsError.message);
    }
  } else {
    console.log(`   총 개수: ${collectionsCount || 0}`);
    if (collections && collections.length > 0) {
      console.log(`   샘플 데이터 (최대 10개):`);
      collections.forEach((col, idx) => {
        console.log(`   ${idx + 1}. ${col.contract_address} - ${col.name || 'No name'}`);
      });
    } else {
      console.log('   데이터 없음');
    }
  }

  console.log('\n');

  // 4. 특정 컨트랙트 확인 (명령줄 인자로 받기)
  const contractAddress = process.argv[2];
  if (contractAddress) {
    console.log(`🔍 특정 컨트랙트 확인: ${contractAddress}`);
    const normalizedAddr = contractAddress.toLowerCase();
    
    const { data: contractNFTs, error: contractError, count: contractCount } = await supabase
      .from('nfts')
      .select('*', { count: 'exact', head: false })
      .eq('contract_address', normalizedAddr)
      .limit(20);

    if (contractError) {
      console.error('❌ 조회 실패:', contractError.message);
    } else {
      console.log(`   총 개수: ${contractCount || 0}`);
      if (contractNFTs && contractNFTs.length > 0) {
        console.log(`   샘플 데이터:`);
        contractNFTs.forEach((nft, idx) => {
          console.log(`   ${idx + 1}. #${nft.token_id} - ${nft.name || 'No name'}`);
        });
      } else {
        console.log('   ⚠️  이 컨트랙트에는 데이터가 없습니다!');
      }
    }
  }

  console.log('\n✅ 확인 완료');
  console.log('\n💡 특정 컨트랙트 확인: npx tsx scripts/check-supabase-data.ts <contract-address>');
}

checkSupabaseData().catch(console.error);

