/**
 * 이미지 상수 정의
 * 모든 페이지에서 동일한 이미지를 사용하도록 통일
 */

import { DEFAULT_FALLBACK } from './imagePlaceholder';
import { COMMON_IMAGES } from './commonResources';

// 모든 곳에서 사용할 기본 이미지
export const DEFAULT_IMAGES = {
  // Placeholder/Fallback (로딩 실패 시)
  FALLBACK: DEFAULT_FALLBACK,
  // 기본 프로젝트/컬렉션 이미지
  DEFAULT_PROJECT: COMMON_IMAGES.LOGO,
  // 기본 NFT 이미지
  DEFAULT_NFT: DEFAULT_FALLBACK,
  // 로고
  LOGO: COMMON_IMAGES.LOGO,
} as const;

/**
 * 이미지 URL 정규화
 * - IPFS URL 처리
 * - 빈 문자열이나 null 처리
 */
export function normalizeImageUrl(url: string | null | undefined): string {
  if (!url || url.trim() === '') {
    return DEFAULT_FALLBACK;
  }
  return url;
}








