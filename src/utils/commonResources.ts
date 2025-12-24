/**
 * 공통 리소스 정의
 * 모든 페이지에서 동일한 이미지와 리소스를 사용하도록 통일
 */

import reaperDuckImage from '../../imports/reaper-duck.png';
import logoImage from '../../imports/logo.png';

// 공통 이미지 리소스 - 모든 곳에서 동일하게 사용
export const COMMON_IMAGES = {
  // 기본 로고 (reaper-duck.png)
  LOGO: reaperDuckImage,
  // Placeholder/Fallback 이미지 (logo.png)
  PLACEHOLDER: logoImage,
  // 기본 프로젝트 이미지
  DEFAULT_PROJECT: reaperDuckImage,
} as const;

/**
 * 블록체인별 Explorer URL 생성
 */
export function getBlockchainExplorerUrl(
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora',
  type: 'address' | 'tx' | 'token',
  value: string
): string {
  const baseUrls = {
    ethereum: {
      address: 'https://etherscan.io/address',
      tx: 'https://etherscan.io/tx',
      token: 'https://etherscan.io/token',
    },
    kaia: {
      address: 'https://kaiascan.io/address',
      tx: 'https://kaiascan.io/tx',
      token: 'https://kaiascan.io/token',
    },
    terra: {
      address: 'https://finder.terra.money/mainnet/address',
      tx: 'https://finder.terra.money/mainnet/tx',
      token: 'https://finder.terra.money/mainnet/address',
    },
    zora: {
      address: 'https://explore.zora.energy/address',
      tx: 'https://explore.zora.energy/tx',
      token: 'https://explore.zora.energy/address',
    },
  };

  return `${baseUrls[blockchain][type]}/${value}`;
}

/**
 * RPC URL 가져오기
 */
export function getRpcUrl(blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora'): string {
  const rpcUrls = {
    ethereum: 'https://ethereum.publicnode.com',
    kaia: 'https://public-en.node.kaia.io', // Kaia 공식 RPC (klaytn이 아님)
    zora: 'https://rpc.zora.energy',
    terra: 'https://terra-classic-rpc.publicnode.com',
  };

  return rpcUrls[blockchain];
}

/**
 * 블록체인 추론 (주소로부터)
 */
export function inferBlockchain(address: string): 'ethereum' | 'kaia' | 'terra' | 'zora' {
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


