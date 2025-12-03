/**
 * IPFS Image Component
 * 
 * IPFS에서 이미지를 효율적으로 로드하고 표시하는 컴포넌트
 * - 자동 CDN 라우팅
 * - 로딩 상태 표시
 * - 에러 처리 및 fallback 이미지
 * - 캐싱 지원
 */

import { useState, useEffect } from 'react';
import { getIPFSImageUrl } from '../utils/ipfsCDN';
import logoImage from '../../imports/logo.png';

interface IPFSImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string; // IPFS URL 또는 일반 URL
  fallback?: string; // 로드 실패 시 대체 이미지
  placeholder?: string; // 로딩 중 표시할 이미지
  onLoadComplete?: (url: string | null) => void;
  onLoadError?: (error: Error) => void;
}

export function IPFSImage({
  src,
  fallback = logoImage,
  placeholder = logoImage,
  onLoadComplete,
  onLoadError,
  alt = '',
  className = '',
  ...props
}: IPFSImageProps) {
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
        // IPFS CDN을 통해 이미지 URL 가져오기
        const url = await getIPFSImageUrl(src, {
          timeout: 8000,
          useCache: true,
        });

        if (cancelled) return;

        if (url) {
          setImageUrl(url);
          setIsLoading(false);
          setHasError(false);
          onLoadComplete?.(url);
        } else {
          setImageUrl(null);
          setIsLoading(false);
          setHasError(true);
          const error = new Error(`Failed to load image: ${src}`);
          onLoadError?.(error);
        }
      } catch (error) {
        if (cancelled) return;

        setImageUrl(null);
        setIsLoading(false);
        setHasError(true);
        const err = error instanceof Error ? error : new Error('Unknown error');
        onLoadError?.(err);
      }
    };

    loadImage();

    return () => {
      cancelled = true;
    };
  }, [src, onLoadComplete, onLoadError]);

  // 로딩 중 - placeholder 기본값 사용
  if (isLoading) {
    return (
      <img
        src={placeholder || logoImage}
        alt={alt}
        className={className}
        {...props}
      />
    );
  }

  // 에러 발생 또는 URL 없음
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

  // 정상 로드
  return (
    <img
      src={imageUrl}
      alt={alt}
      className={className}
      onError={() => {
        setHasError(true);
        setImageUrl(null);
      }}
      {...props}
    />
  );
}

