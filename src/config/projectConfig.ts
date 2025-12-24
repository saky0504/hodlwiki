/**
 * Project Configuration
 * Admin이 관리할 수 있는 프로젝트 설정 파일
 * 
 * 이 파일을 수정하여 배너 슬라이드, 컬렉션 정보, 제작자 정보 등을 관리할 수 있습니다.
 */

import cover1 from '../../imports/cover1.png';
import cover2 from '../../imports/cover2.png';
import cover3 from '../../imports/cover3.png';
import cover4 from '../../imports/cover4.png';
import cover5 from '../../imports/cover5.png';

export type BlockchainType = 'ethereum' | 'kaia' | 'terra' | 'zora';

export interface BannerSlideConfig {
  image: string;
  color: string;
  contractAddress?: string;
  blockchain?: BlockchainType;
}

export interface CollectionConfig {
  id: string;
  name: string;
  image?: string;
  blockchain?: BlockchainType;
  // 초기값들 (실제 데이터는 IPFS/컨트랙트에서 가져옴)
  floorPrice?: number;
  volume24h?: number;
  change24h?: number;
  listedCount?: number;
  totalSupply?: number;
  dormantDays?: number;
}

/**
 * 배너 슬라이드 설정
 * Admin이 여기서 배너 슬라이드 정보를 관리할 수 있습니다.
 */
export const bannerSlidesConfig: BannerSlideConfig[] = [
  {
    image: cover1,
    color: '#00ff88',
    contractAddress: '0xbcafe3dca875b3b67a722ab73e971e0c73d14c34',
    blockchain: 'zora',
  },
  {
    image: cover2,
    color: '#00ff88',
    // 정보 없음 - contractAddress가 없으면 정보 표시 안 함
  },
  {
    image: cover3,
    color: '#00ff88',
    contractAddress: '0x60e4d786628fea6478f785a6d7e704777c86a7c6',
    blockchain: 'kaia',
  },
  {
    image: cover4,
    color: '#00ff88',
    contractAddress: '0x46fdfcb3cd89a1c54d36ee83a4adc184747b40d9',
    blockchain: 'ethereum',
  },
  {
    image: cover5,
    color: '#00ff88',
    contractAddress: '0xce70eef5adac126c37c8bc0c1228d48b70066d03',
    blockchain: 'kaia',
  },
];

/**
 * 알려진 컬렉션의 제작자 정보 매핑
 * IPFS/메타데이터에서 가져올 수 없을 때 사용됩니다.
 * Admin이 여기서 제작자 정보를 관리할 수 있습니다.
 */
export const knownCreators: Record<string, string> = {
  '0x60e4d786628fea6478f785a6d7e704777c86a7c6': 'Yuga Labs', // Mutant Ape Yacht Club
  // 'Unknown' 값은 제거 - 제작자 정보가 없으면 표시하지 않음
  // 다른 알려진 컬렉션들 추가 가능
};

/**
 * 컬렉션 초기 설정
 * Admin이 여기서 컬렉션 목록을 관리할 수 있습니다.
 */
export const collectionsConfig: CollectionConfig[] = [
  {
    id: '0xbcafe3dca875b3b67a722ab73e971e0c73d14c34',
    name: 'Duckup',
    blockchain: 'zora',
  },
  {
    id: '0x8f5aa6b6dcd2d952a22920e8fe3f798471d05901',
    name: '0x8f5a...5901',
    blockchain: 'kaia',
  },
  {
    id: '0x46dbdc7965cf3cd2257c054feab941a05ff46488',
    name: '0x46db...6488',
    blockchain: 'kaia',
  },
  {
    id: '0xd643bb39f81ff9079436f726d2ed27abc547cb38',
    name: '0xd643...cb38',
    blockchain: 'kaia',
  },
  {
    id: '0xce70eef5adac126c37c8bc0c1228d48b70066d03',
    name: 'Bellygom World Official',
    blockchain: 'kaia',
  },
  {
    id: '0x46fdfcb3cd89a1c54d36ee83a4adc184747b40d9',
    name: '0x46fd...40d9',
    blockchain: 'ethereum',
  },
  {
    id: '0x60e4d786628fea6478f785a6d7e704777c86a7c6',
    name: 'Mutant Ape Yacht Club',
    blockchain: 'kaia',
  },
];

/**
 * CDN 설정
 * Admin이 CDN 관련 설정을 관리할 수 있습니다.
 */
export const cdnConfig = {
  // IPFS 이미지 가져올 때 기본 설정
  defaultImageTimeout: 8000,
  useCache: true,
  
  // NFT 메타데이터 가져올 때 설정
  metadataTimeout: 6000,
  
  // 이미지 검증 설정
  verifyImages: true,
  
  // 캐시 TTL (밀리초)
  cacheTTL: 60 * 60 * 1000, // 1시간
};

