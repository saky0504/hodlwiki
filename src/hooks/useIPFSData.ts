/**
 * IPFS 데이터 로딩 훅
 * 모든 페이지에서 IPFS 데이터를 일관되게 로드하고 CDN 캐싱을 활용
 */

import { useState, useEffect, useCallback } from 'react';
import { getIPFSImageUrl, getIPFSMetadata } from '../utils/ipfsCDN';

/**
 * IPFS 이미지 URL 로드 (CDN 캐싱 포함)
 */
export function useIPFSImage(ipfsUrl: string | null | undefined) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!ipfsUrl) {
      setImageUrl(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const loadImage = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // IPFS CDN 사용 (캐싱 활성화)
        const url = await getIPFSImageUrl(ipfsUrl, {
          timeout: 8000,
          useCache: true, // CDN 캐싱 활성화
        });

        if (!cancelled) {
          if (url) {
            setImageUrl(url);
            setIsLoading(false);
          } else {
            setError(new Error(`Failed to load image: ${ipfsUrl}`));
            setIsLoading(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
          setIsLoading(false);
        }
      }
    };

    loadImage();

    return () => {
      cancelled = true;
    };
  }, [ipfsUrl]);

  return { imageUrl, isLoading, error };
}

/**
 * IPFS 메타데이터 로드 (CDN 캐싱 포함)
 */
export function useIPFSMetadata(ipfsUrl: string | null | undefined) {
  const [metadata, setMetadata] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!ipfsUrl) {
      setMetadata(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const loadMetadata = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // IPFS CDN 사용 (캐싱 활성화)
        const data = await getIPFSMetadata(ipfsUrl, {
          timeout: 10000,
          useCache: true, // CDN 캐싱 활성화
        });

        if (!cancelled) {
          if (data) {
            setMetadata(data);
            setIsLoading(false);
          } else {
            setError(new Error(`Failed to load metadata: ${ipfsUrl}`));
            setIsLoading(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
          setIsLoading(false);
        }
      }
    };

    loadMetadata();

    return () => {
      cancelled = true;
    };
  }, [ipfsUrl]);

  return { metadata, isLoading, error };
}

/**
 * 여러 IPFS 이미지를 동시에 로드 (배치 처리)
 */
export function useIPFSImages(ipfsUrls: (string | null | undefined)[]) {
  const [images, setImages] = useState<Record<number, string | null>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [errors, setErrors] = useState<Record<number, Error>>({});

  useEffect(() => {
    let cancelled = false;

    const loadImages = async () => {
      setIsLoading(true);
      setImages({});
      setErrors({});

      const loadPromises = ipfsUrls.map(async (url, index) => {
        if (!url) {
          return { index, url: null, error: null };
        }

        try {
          const loadedUrl = await getIPFSImageUrl(url, {
            timeout: 8000,
            useCache: true,
          });
          return { index, url: loadedUrl, error: null };
        } catch (err) {
          return {
            index,
            url: null,
            error: err instanceof Error ? err : new Error('Unknown error'),
          };
        }
      });

      const results = await Promise.all(loadPromises);

      if (!cancelled) {
        const loadedImages: Record<number, string | null> = {};
        const loadedErrors: Record<number, Error> = {};

        results.forEach(({ index, url, error }) => {
          if (url) {
            loadedImages[index] = url;
          }
          if (error) {
            loadedErrors[index] = error;
          }
        });

        setImages(loadedImages);
        setErrors(loadedErrors);
        setIsLoading(false);
      }
    };

    loadImages();

    return () => {
      cancelled = true;
    };
  }, [ipfsUrls.join(',')]); // URLs가 변경될 때만 재로드

  return { images, isLoading, errors };
}








