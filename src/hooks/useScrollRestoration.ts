import { useEffect, useRef } from 'react';

/**
 * 페이지별 스크롤 위치를 저장하고 복원하는 훅
 */
export function useScrollRestoration(pageKey: string) {
  const hasRestored = useRef(false);

  useEffect(() => {
    // 페이지 진입 시 저장된 스크롤 위치 복원
    if (!hasRestored.current) {
      const savedScroll = sessionStorage.getItem(`scroll-${pageKey}`);
      if (savedScroll) {
        // 페이지가 완전히 렌더링된 후 스크롤 복원
        setTimeout(() => {
          window.scrollTo(0, parseInt(savedScroll, 10));
          hasRestored.current = true;
        }, 100);
      } else {
        hasRestored.current = true;
      }
    }

    // 스크롤 위치 저장 (debounce 적용)
    let scrollTimeout: NodeJS.Timeout;
    const handleScroll = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        sessionStorage.setItem(`scroll-${pageKey}`, String(window.scrollY || document.documentElement.scrollTop));
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, [pageKey]);

  // 컴포넌트 언마운트 시 현재 스크롤 위치 저장
  useEffect(() => {
    return () => {
      sessionStorage.setItem(`scroll-${pageKey}`, String(window.scrollY || document.documentElement.scrollTop));
    };
  }, [pageKey]);
}



