/**
 * Node.js 스크립트용 프로젝트 설정 파일
 * 
 * 이 파일은 projectConfig.ts에서 컨트랙트 주소와 블록체인 정보만 추출한 버전입니다.
 * Node.js 스크립트에서는 이미지 import가 불가능하므로, 이미지 없이 컨트랙트 정보만 제공합니다.
 * 
 * 주의: projectConfig.ts를 수정할 때 이 파일도 함께 업데이트해야 합니다!
 */

export type BlockchainType = 'ethereum' | 'kaia' | 'terra' | 'zora';

export interface BannerSlideConfig {
  contractAddress?: string;
  blockchain?: BlockchainType;
}

export interface CollectionConfig {
  id: string;
  name: string;
  blockchain?: BlockchainType;
}

/**
 * 배너 슬라이드 설정 (스크립트용 - 이미지 제외)
 * projectConfig.ts의 bannerSlidesConfig와 동기화 필요
 */
export const bannerSlidesConfig: BannerSlideConfig[] = [
  {
    contractAddress: '0xbcafe3dca875b3b67a722ab73e971e0c73d14c34',
    blockchain: 'zora',
  },
  {
    // 정보 없음 - cover2
  },
  {
    contractAddress: '0x60e4d786628fea6478f785a6d7e704777c86a7c6',
    blockchain: 'ethereum',
  },
  {
    contractAddress: '0x46fdfcb3cd89a1c54d36ee83a4adc184747b40d9',
    blockchain: 'ethereum',
  },
  {
    contractAddress: '0xce70eef5adac126c37c8bc0c1228d48b70066d03',
    blockchain: 'kaia',
  },
];

/**
 * 컬렉션 초기 설정 (스크립트용)
 * projectConfig.ts의 collectionsConfig와 동기화 필요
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
    name: '0xce70...6d03',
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
    blockchain: 'ethereum',
  },
];

