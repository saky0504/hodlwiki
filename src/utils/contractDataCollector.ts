import { createClient } from '@supabase/supabase-js';
import { fetchContractData, fetchNFTMetadata } from './contractUtils';
import { batchSyncNFTs } from './adminBatchJob';
import type { BlockchainType } from '../config/projectConfig';

/**
 * 블록체인 추론 (주소로부터)
 * Node.js 환경에서도 사용 가능하도록 commonResources와 분리
 */
function inferBlockchain(address: string): BlockchainType {
  // 주소 형식이나 다른 힌트로 블록체인 추론
  // 기본값은 ethereum
  if (address.toLowerCase().includes('kaia')) {
    return 'kaia';
  }
  if (address.toLowerCase().includes('terra')) {
    return 'terra';
  }
  if (address.toLowerCase().includes('zora')) {
    return 'zora';
  }
  return 'ethereum';
}

/**
 * 컨트랙트/메타데이터 수집 전용 Admin 유틸
 *
 * - Node.js / 서버 환경에서만 사용해야 합니다.
 * - 브라우저(React 컴포넌트)에서 직접 import 하지 마세요.
 *
 * 책임:
 * - 온체인 컨트랙트 정보(name/symbol/totalSupply) 조회
 * - 대표 NFT 메타데이터를 통해 이미지/description 추출
 * - Supabase `nfts` 테이블로 전체 메타데이터 미러링 (batchSyncNFTs 재사용)
 * - 필요 시 별도 테이블(예: collections)에 upsert 시도 – 존재하지 않으면 조용히 무시
 */

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// collections 테이블 upsert 등에만 사용 – nfts 동기화는 기존 batchSyncNFTs의 클라이언트를 그대로 사용
const supabaseAdmin =
  supabaseUrl && supabaseServiceRoleKey
    ? createClient(supabaseUrl, supabaseServiceRoleKey)
    : null;

export interface CollectedContractSummary {
  contractAddress: string;
  blockchain: BlockchainType;
  name: string;
  symbol?: string;
  totalSupply: number;
  image?: string;
  description?: string;
}

export interface ContractDataCollectorResult {
  summary: CollectedContractSummary;
  nftSync: {
    success: boolean;
    processed?: number;
    saved?: number;
    message?: string;
    error?: unknown;
  };
}

/**
 * 컨트랙트 주소 하나를 기준으로:
 * - 온체인 컨트랙트 정보 조회
 * - 대표 NFT 메타데이터 기반 이미지/description 추출
 * - 전체 NFT 메타데이터를 Supabase `nfts` 테이블로 미러링
 *
 * 사용 예시 (Node/스크립트):
 *   await collectContractData('0x46dbdc7965cf3cd2257c054feab941a05ff46488', 'kaia')
 */
export async function collectContractData(
  contractAddress: string,
  blockchainOverride?: BlockchainType,
): Promise<ContractDataCollectorResult> {
  if (!contractAddress || !contractAddress.startsWith('0x') || contractAddress.length !== 42) {
    throw new Error(`Invalid contract address: ${contractAddress}`);
  }

  const blockchain: BlockchainType = blockchainOverride || inferBlockchain(contractAddress);

  // 1) 온체인 컨트랙트 기본 정보
  const contractData = await fetchContractData(contractAddress, blockchain);

  // 2) 대표 NFT 메타데이터 기반 이미지/description 추출
  let image: string | undefined;
  let description: string | undefined;
  const tokenIdsToTry = ['0', '1', '2', '3', '10', '100'];

  for (const tokenId of tokenIdsToTry) {
    try {
      const metadata = await fetchNFTMetadata(contractAddress, tokenId, blockchain);
      if (metadata) {
        if (!image && typeof metadata.image === 'string' && metadata.image.trim() !== '') {
          image = metadata.image;
        }
        if (!description && typeof metadata.description === 'string' && metadata.description.trim() !== '') {
          description = metadata.description;
        }
      }
      if (image && description) break;
    } catch {
      // 해당 tokenId 실패 시 다음으로 진행
      continue;
    }
  }

  const summary: CollectedContractSummary = {
    contractAddress: contractAddress.toLowerCase(),
    blockchain,
    name: contractData.name,
    symbol: contractData.symbol,
    totalSupply: contractData.totalSupply,
    image,
    description,
  };

  // 3) NFT 전체 메타데이터 Supabase 미러링 (기존 배치 유틸 재사용)
  const nftSync = await batchSyncNFTs(contractAddress, blockchain).catch((error) => {
    return {
      success: false,
      error,
    };
  });

  // 4) 선택적으로 collections 테이블에 컨트랙트 요약 정보 upsert (테이블이 없으면 그냥 무시)
  if (supabaseAdmin) {
    try {
      await supabaseAdmin
        .from('collections')
        .upsert(
          {
            contract_address: summary.contractAddress,
            blockchain: summary.blockchain,
            name: summary.name,
            symbol: summary.symbol ?? null,
            total_supply: summary.totalSupply,
            image: summary.image ?? null,
            description: summary.description ?? null,
          },
          { onConflict: 'contract_address' },
        );
    } catch {
      // collections 테이블이 없거나 컬럼이 다른 경우에도 전체 흐름에는 영향 주지 않음
    }
  }

  return {
    summary,
    nftSync:
      'success' in nftSync
        ? nftSync
        : {
            success: false,
            error: nftSync,
          },
  };
}

