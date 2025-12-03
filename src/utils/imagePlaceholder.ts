/**
 * 이미지 Placeholder 유틸리티
 * 
 * 모든 이미지의 placeholder를 logo.png로 통일
 */

import logoImage from '../../imports/logo.png';

// 전역 placeholder 이미지
export const DEFAULT_PLACEHOLDER = logoImage;
export const DEFAULT_FALLBACK = logoImage;

// 이미지 에러 핸들러 (logo.png로 fallback)
export function createImageErrorHandler() {
  return (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const img = e.currentTarget;
    if (img.src !== logoImage) {
      img.src = logoImage;
    }
  };
}

