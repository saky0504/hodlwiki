/**
 * IPFS 이미지 래퍼 컴포넌트
 * 모든 이미지를 IPFS에서 로드하고 CDN 캐싱 활용
 */

import { useIPFSImage } from '../../hooks/useIPFSData';
import { PLACEHOLDER_IMAGE } from '../../utils/imageUtils';

interface IPFSImageWrapperProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | null | undefined; // IPFS URL 또는 일반 URL
  fallback?: string; // 로드 실패 시 대체 이미지
  placeholder?: string; // 로딩 중 표시할 이미지
}

export function IPFSImageWrapper({
  src,
  fallback = PLACEHOLDER_IMAGE,
  placeholder = PLACEHOLDER_IMAGE,
  alt = '',
  className = '',
  ...props
}: IPFSImageWrapperProps) {
  const { imageUrl, isLoading } = useIPFSImage(src);

  // 로딩 중 또는 이미지 URL이 없을 때 placeholder 표시
  if (isLoading || !imageUrl) {
    return (
      <img
        src={placeholder}
        alt={alt || 'Loading...'}
        className={className}
        {...props}
      />
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      className={className}
      onError={(e) => {
        // 로드 실패 시 fallback 사용
        const img = e.currentTarget;
        if (img.src !== fallback) {
          img.src = fallback;
        }
      }}
      {...props}
    />
  );
}








