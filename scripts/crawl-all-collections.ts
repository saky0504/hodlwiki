#!/usr/bin/env tsx
/**
 * 모든 등록된 컬렉션 크롤링 스크립트
 * 
 * projectConfig.ts에 등록된 모든 컬렉션을 크롤링하여 Supabase에 저장합니다.
 * 
 * 사용법:
 *   npx tsx scripts/crawl-all-collections.ts
 * 
 * 옵션:
 *   --dry-run: 실제 저장하지 않고 크롤링만 테스트
 *   --collection=<id>: 특정 컬렉션만 크롤링
 */

import 'dotenv/config';
import { batchSyncNFTs } from '../src/utils/adminBatchJob';
import { collectionsConfig, bannerSlidesConfig, type BlockchainType } from '../src/config/projectConfig.node';

interface CollectionToCrawl {
  contractAddress: string;
  blockchain: BlockchainType;
  name: string;
  source: 'collectionsConfig' | 'bannerSlidesConfig';
}

/**
 * 등록된 모든 컬렉션 주소 수집
 */
function getAllCollections(): CollectionToCrawl[] {
  const collections: CollectionToCrawl[] = [];
  const seen = new Set<string>();

  // 1. collectionsConfig에서 수집
  collectionsConfig.forEach((config) => {
    if (
      config.id.startsWith('0x') &&
      config.id.length === 42 &&
      config.blockchain &&
      !seen.has(config.id.toLowerCase())
    ) {
      collections.push({
        contractAddress: config.id,
        blockchain: config.blockchain,
        name: config.name || config.id,
        source: 'collectionsConfig',
      });
      seen.add(config.id.toLowerCase());
    }
  });

  // 2. bannerSlidesConfig에서 수집 (중복 제거)
  bannerSlidesConfig.forEach((slide) => {
    if (
      slide.contractAddress &&
      slide.contractAddress.startsWith('0x') &&
      slide.contractAddress.length === 42 &&
      slide.blockchain &&
      !seen.has(slide.contractAddress.toLowerCase())
    ) {
      collections.push({
        contractAddress: slide.contractAddress,
        blockchain: slide.blockchain,
        name: slide.contractAddress,
        source: 'bannerSlidesConfig',
      });
      seen.add(slide.contractAddress.toLowerCase());
    }
  });

  return collections;
}

/**
 * 크롤링 결과 요약
 */
interface CrawlResult {
  contractAddress: string;
  name: string;
  blockchain: BlockchainType;
  success: boolean;
  processed?: number;
  saved?: number;
  error?: string;
  duration: number;
}

async function crawlCollection(
  collection: CollectionToCrawl,
  dryRun: boolean = false,
): Promise<CrawlResult> {
  const startTime = Date.now();
  const { contractAddress, blockchain, name } = collection;

  console.log(`\n📦 [${collection.source}] ${name}`);
  console.log(`   Contract: ${contractAddress}`);
  console.log(`   Blockchain: ${blockchain}`);

  if (dryRun) {
    console.log('   ⚠️  DRY RUN: 실제 저장하지 않습니다.');
    return {
      contractAddress,
      name,
      blockchain,
      success: true,
      processed: 0,
      saved: 0,
      duration: Date.now() - startTime,
    };
  }

  try {
    const result = await batchSyncNFTs(contractAddress, blockchain);

    const duration = Date.now() - startTime;

    if (result.success) {
      console.log(`   ✅ 완료: ${result.processed}개 처리, ${result.saved}개 저장 (${(duration / 1000).toFixed(1)}초)`);
      return {
        contractAddress,
        name,
        blockchain,
        success: true,
        processed: result.processed,
        saved: result.saved,
        duration,
      };
    } else {
      console.log(`   ❌ 실패: ${result.message || result.error || 'Unknown error'}`);
      return {
        contractAddress,
        name,
        blockchain,
        success: false,
        error: result.message || result.error || 'Unknown error',
        duration,
      };
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.log(`   ❌ 오류 발생: ${errorMessage}`);
    return {
      contractAddress,
      name,
      blockchain,
      success: false,
      error: errorMessage,
      duration,
    };
  }
}

async function main() {
  const args = process.argv.slice(2);

  // 옵션 파싱
  const dryRun = args.includes('--dry-run');
  const collectionFilter = args.find((arg) => arg.startsWith('--collection='));
  const specificCollection = collectionFilter ? collectionFilter.split('=')[1] : null;

  // 환경 변수 확인
  if (!dryRun && (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    console.error('❌ Missing environment variables:');
    console.error('   SUPABASE_URL');
    console.error('   SUPABASE_SERVICE_ROLE_KEY');
    console.error('');
    console.error('Set them in your environment or create a .env file in the project root.');
    process.exit(1);
  }

  // 등록된 컬렉션 수집
  let collectionsToCrawl = getAllCollections();

  // 특정 컬렉션만 크롤링하는 경우
  if (specificCollection) {
    collectionsToCrawl = collectionsToCrawl.filter(
      (c) => c.contractAddress.toLowerCase() === specificCollection.toLowerCase(),
    );
    if (collectionsToCrawl.length === 0) {
      console.error(`❌ 컬렉션을 찾을 수 없습니다: ${specificCollection}`);
      process.exit(1);
    }
  }

  if (collectionsToCrawl.length === 0) {
    console.error('❌ 크롤링할 컬렉션이 없습니다.');
    console.error('   projectConfig.ts에 컬렉션을 추가해주세요.');
    process.exit(1);
  }

  console.log('🚀 모든 등록된 컬렉션 크롤링 시작');
  console.log(`   총 ${collectionsToCrawl.length}개의 컬렉션 발견`);
  if (dryRun) {
    console.log('   ⚠️  DRY RUN 모드: 실제 저장하지 않습니다.');
  }
  console.log('');

  // 컬렉션별 크롤링
  const results: CrawlResult[] = [];
  const startTime = Date.now();

  for (let i = 0; i < collectionsToCrawl.length; i++) {
    const collection = collectionsToCrawl[i];
    console.log(`[${i + 1}/${collectionsToCrawl.length}]`);

    const result = await crawlCollection(collection, dryRun);
    results.push(result);

    // 다음 컬렉션 전에 잠시 대기 (Rate limiting 방지)
    if (i < collectionsToCrawl.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 2000)); // 2초 대기
    }
  }

  // 결과 요약
  const totalDuration = Date.now() - startTime;
  const successful = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;
  const totalProcessed = results.reduce((sum, r) => sum + (r.processed || 0), 0);
  const totalSaved = results.reduce((sum, r) => sum + (r.saved || 0), 0);

  console.log('\n' + '='.repeat(60));
  console.log('📊 크롤링 결과 요약');
  console.log('='.repeat(60));
  console.log(`   총 컬렉션: ${collectionsToCrawl.length}개`);
  console.log(`   ✅ 성공: ${successful}개`);
  console.log(`   ❌ 실패: ${failed}개`);
  if (!dryRun) {
    console.log(`   📦 처리된 NFT: ${totalProcessed.toLocaleString()}개`);
    console.log(`   💾 저장된 NFT: ${totalSaved.toLocaleString()}개`);
  }
  console.log(`   ⏱️  총 소요 시간: ${(totalDuration / 1000 / 60).toFixed(1)}분`);

  if (failed > 0) {
    console.log('\n❌ 실패한 컬렉션:');
    results
      .filter((r) => !r.success)
      .forEach((r) => {
        console.log(`   - ${r.name} (${r.contractAddress}): ${r.error || 'Unknown error'}`);
      });
  }

  console.log('\n' + '='.repeat(60));
  console.log('');

  // 종료 코드
  process.exit(failed > 0 ? 1 : 0);
}

main();

