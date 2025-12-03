/**
 * 공통 NFT 이미지 컴포넌트
 * 모든 페이지에서 동일한 규칙으로 이미지를 표시
 * - IPFS CDN 자동 사용
 * - Placeholder 자동 적용
 * - 에러 처리 자동화
 */

import { useState, useEffect } from 'react';
import { getIPFSImageUrl } from '../../utils/ipfsCDN';
import { DEFAULT_FALLBACK } from '../../utils/imagePlaceholder';

interface NFTImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string; // IPFS URL 또는 일반 URL
  fallback?: string; // 로드 실패 시 대체 이미지 (기본값: DEFAULT_FALLBACK)
  placeholder?: string; // 로딩 중 표시할 이미지 (기본값: DEFAULT_FALLBACK)
  useCDN?: boolean; // IPFS CDN 사용 여부 (기본값: true)
}

/**
 * 모든 페이지에서 사용하는 공통 NFT 이미지 컴포넌트
 * - IPFS CDN 자동 적용
 * - Placeholder 자동 적용
 * - 에러 처리 자동화
 */
export function NFTImage({
  src,
  fallback = DEFAULT_FALLBACK,
  placeholder = DEFAULT_FALLBACK,
  useCDN = true,
  alt = '',
  className = '',
  onError,
  ...props
}: NFTImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadImage = async () => {
      if (!src) {
        setImageUrl(null);
        setIsLoading(false);
        setHasError(true);
        return;
      }

      setIsLoading(true);
      setHasError(false);

      try {
        let url: string | null = null;

        // IPFS CDN 사용
        if (useCDN) {
          url = await getIPFSImageUrl(src, {
            timeout: 8000,
            useCache: true,
          });
        } else {
          // 일반 URL이면 그대로 사용
          if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
            url = src;
          }
        }

        if (cancelled) return;

        if (url) {
          setImageUrl(url);
          setIsLoading(false);
          setHasError(false);
        } else {
          setImageUrl(null);
          setIsLoading(false);
          setHasError(true);
        }
      } catch (error) {
        if (cancelled) return;
        setImageUrl(null);
        setIsLoading(false);
        setHasError(true);
      }
    };

    loadImage();

    return () => {
      cancelled = true;
    };
  }, [src, useCDN]);

  // 로딩 중 - placeholder 표시
  if (isLoading) {
    return (
      <img
        src={placeholder}
        alt={alt}
        className={className}
        {...props}
      />
    );
  }

  // 에러 발생 또는 URL 없음 - fallback 표시
  if (hasError || !imageUrl) {
    return (
      <img
        src={fallback}
        alt={alt || 'Failed to load image'}
        className={className}
        {...props}
      />
    );
  }

  // 정상 로드 - 실제 이미지 표시
  return (
    <img
      src={imageUrl}
      alt={alt}
      className={className}
      onError={(e) => {
        setHasError(true);
        setImageUrl(null);
        onError?.(e);
      }}
      {...props}
    />
  );
}

