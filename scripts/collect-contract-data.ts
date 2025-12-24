#!/usr/bin/env tsx
/**
 * 컨트랙트 전체 데이터 수집 스크립트
 *
 * 사용법:
 *   pnpm tsx scripts/collect-contract-data.ts 0x46dbdc7965cf3cd2257c054feab941a05ff46488 kaia
 *
 * - 컨트랙트 정보(name, symbol, totalSupply)를 Supabase collections 테이블에 저장
 * - 모든 NFT 메타데이터를 Supabase nfts 테이블에 배치 수집
 *
 * 필요 환경변수 (.env 또는 실행 환경):
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import 'dotenv/config';
import { collectContractData } from '../src/utils/contractDataCollector';
import type { BlockchainType } from '../src/config/projectConfig';

async function main() {
  const contractAddress =
    process.argv[2] || '0x46dbdc7965cf3cd2257c054feab941a05ff46488';
  const blockchain = (process.argv[3] as BlockchainType) || 'kaia';

  // 간단 검증
  if (!contractAddress.startsWith('0x') || contractAddress.length !== 42) {
    // eslint-disable-next-line no-console
    console.error(
      `[collect-contract-data] Invalid contract address: ${contractAddress}`,
    );
    process.exit(1);
  }

  // eslint-disable-next-line no-console
  console.log(
    `[collect-contract-data] Collecting data for ${contractAddress} on ${blockchain}...`,
  );

  try {
    const result = await collectContractData(contractAddress, blockchain);

    // eslint-disable-next-line no-console
    console.log(
      `[collect-contract-data] done: ${JSON.stringify(result, null, 2)}`,
    );
    process.exit(result.nftSync.success ? 0 : 1);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[collect-contract-data] Unexpected error:', error);
    process.exit(1);
  }
}

main();






