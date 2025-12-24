/**
 * IPFS CDN 유틸리티
 * 
 * IPFS에서 이미지와 메타데이터를 효율적으로 가져오는 CDN 시스템
 * - 다중 게이트웨이 지원 (fallback)
 * - 메모리 캐싱
 * - 성능 최적화
 * - 이미지 검증
 */

// IPFS 게이트웨이 목록 (성능 순서로 정렬, CORS 지원 확인)
// gateway.ipfs.io, ipfs.io, gateway.pinata.cloud (429 에러), cloudflare-ipfs.com (DNS 에러) 제거
const IPFS_GATEWAYS = [
  'https://dweb.link/ipfs/',                // 1. Protocol Labs dweb.link (CORS 지원)
  'https://4everland.io/ipfs/',             // 2. 4EVERLAND (CORS 지원)
] as const;

// 메모리 캐시 (브라우저 세션 동안 유지)
const imageCache = new Map<string, { url: string; timestamp: number }>();
const metadataCache = new Map<string, { data: any; timestamp: number }>();

// 캐시 TTL (Time To Live) - 1시간
const CACHE_TTL = 60 * 60 * 1000;

// 게이트웨이 성능 추적
interface GatewayStats {
  success: number;
  failures: number;
  avgResponseTime: number;
}

const gatewayStats = new Map<string, GatewayStats>();

// IPFS 해시 추출 함수
export function extractIPFSHash(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  
  // 정규화: 쿼리 파라미터와 프래그먼트 제거
  const cleanUrl = url.split('?')[0].split('#')[0].trim();
  
  // ipfs://Qm... or ipfs://ipfs/Qm... or ipfs://bafy...
  if (cleanUrl.startsWith('ipfs://')) {
    const hash = cleanUrl.replace('ipfs://', '').replace(/^ipfs\//, '');
    if (hash && hash.length > 0) {
      return hash;
    }
  }
  
  // ipfs/Qm... or ipfs/bafy...
  if (cleanUrl.startsWith('ipfs/')) {
    const hash = cleanUrl.replace(/^ipfs\//, '');
    if (hash && hash.length > 0) {
      return hash;
    }
  }
  
  // HTTP/HTTPS URL with IPFS hash
  // CIDv0: Qm... (46 chars), CIDv1: bafy... (56+ chars)
  const httpMatch = cleanUrl.match(/\/(?:ipfs|ipns)\/([Qm][a-zA-Z0-9]{44}|b[a-z2-7]{56,}|b[a-z2-7]{40,}|[a-zA-Z0-9]{39,})/);
  if (httpMatch && httpMatch[1]) {
    return httpMatch[1];
  }
  
  // Already just the hash (CIDv0 or CIDv1)
  const cidv0Pattern = /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/;
  const cidv1Pattern = /^b[a-z2-7]{56,}$|^b[a-z2-7]{40,}$/;
  
  if (cidv0Pattern.test(cleanUrl) || cidv1Pattern.test(cleanUrl)) {
    return cleanUrl;
  }
  
  // Generic hash pattern (fallback)
  const genericHashPattern = /^([Qmb][a-zA-Z0-9]{39,})$/;
  const match = cleanUrl.match(genericHashPattern);
  if (match && match[1]) {
    return match[1];
  }
  
  return null;
}

// 이미지 로드 검증 (최적화: HEAD 요청 먼저 시도, 실패 시 이미지 로드)
async function verifyImageLoads(url: string, timeout: number = 8000): Promise<boolean> {
  // HEAD 요청으로 빠르게 확인 (가벼운 검증)
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), Math.min(timeout, 3000)); // HEAD는 3초로 제한
      
      // CORS/429 에러를 조용히 처리
      let response: Response | null = null;
      try {
        response = await fetch(url, {
          method: 'HEAD',
          signal: controller.signal,
          mode: 'cors',
          credentials: 'omit',
        });
      } catch (e) {
        // 모든 에러 조용히 처리
        response = null;
      }
      
      clearTimeout(timeoutId);
      
      // Content-Type이 이미지인지 확인
      if (response && response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.startsWith('image/')) {
          return true;
        }
      }
    } catch {
      // HEAD 실패 시 이미지 로드로 fallback
    }
  }
  
  // HEAD 실패 또는 HEAD를 사용할 수 없는 경우 이미지 로드로 검증
  return new Promise((resolve) => {
    const img = new Image();
    let resolved = false;
    
    const cleanup = () => {
      if (resolved) return;
      resolved = true;
      img.onload = null;
      img.onerror = null;
      img.src = '';
    };
    
    const timeoutId = setTimeout(() => {
      cleanup();
      resolve(false);
    }, timeout);
    
    img.onload = () => {
      // 이미지가 실제로 로드되었는지 확인 (크기가 0이 아닌 경우)
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        cleanup();
        clearTimeout(timeoutId);
        resolve(true);
      } else {
        cleanup();
        clearTimeout(timeoutId);
        resolve(false);
      }
    };
    
    img.onerror = () => {
      cleanup();
      clearTimeout(timeoutId);
      resolve(false);
    };
    
    // CORS 설정 - IPFS 게이트웨이만 crossOrigin 설정 (CORS 지원)
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const isIPFSGateway = IPFS_GATEWAYS.some(gateway => url.startsWith(gateway));
      if (isIPFSGateway) {
        img.crossOrigin = 'anonymous';
      }
    }
    
    img.src = url;
  });
}

// 게이트웨이 성능 추적 업데이트
function updateGatewayStats(gateway: string, success: boolean, responseTime: number) {
  const stats = gatewayStats.get(gateway) || { success: 0, failures: 0, avgResponseTime: 0 };
  
  if (success) {
    stats.success++;
    // 이동 평균 계산
    stats.avgResponseTime = (stats.avgResponseTime * (stats.success - 1) + responseTime) / stats.success;
  } else {
    stats.failures++;
  }
  
  gatewayStats.set(gateway, stats);
}

// 성능 기반 게이트웨이 순서 재정렬
function getOptimizedGatewayOrder(): string[] {
  const gateways = [...IPFS_GATEWAYS];
  
  // 성공률과 응답 시간을 기반으로 정렬
  return gateways.sort((a, b) => {
    const statsA = gatewayStats.get(a) || { success: 0, failures: 0, avgResponseTime: Infinity };
    const statsB = gatewayStats.get(b) || { success: 0, failures: 0, avgResponseTime: Infinity };
    
    const successRateA = statsA.success + statsA.failures > 0 
      ? statsA.success / (statsA.success + statsA.failures) 
      : 0.5;
    const successRateB = statsB.success + statsB.failures > 0 
      ? statsB.success / (statsB.success + statsB.failures) 
      : 0.5;
    
    // 성공률이 높고 응답 시간이 짧은 순으로 정렬
    if (Math.abs(successRateA - successRateB) > 0.1) {
      return successRateB - successRateA;
    }
    return statsA.avgResponseTime - statsB.avgResponseTime;
  });
}

// 캐시에서 가져오기
function getCachedImage(hash: string): string | null {
  const cached = imageCache.get(hash);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.url;
  }
  return null;
}

// 캐시에 저장
function setCachedImage(hash: string, url: string) {
  imageCache.set(hash, { url, timestamp: Date.now() });
}

// IPFS 이미지 URL 가져오기 (다중 게이트웨이 시도)
export async function getIPFSImageUrl(ipfsUrl: string, options?: {
  timeout?: number;
  useCache?: boolean;
}): Promise<string | null> {
  const { timeout = 3000, useCache = true } = options || {}; // 타임아웃 3초로 단축
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isDev = typeof window !== 'undefined' && typeof (import.meta as any) !== 'undefined' && !!(import.meta as any).env?.DEV;
  
  // IPFS 해시 추출
  const hash = extractIPFSHash(ipfsUrl);
  
  if (!hash) {
    // IPFS URL이 아니면 그대로 반환 (HTTP/HTTPS URL인 경우)
    if (ipfsUrl.startsWith('http://') || ipfsUrl.startsWith('https://') || ipfsUrl.startsWith('data:')) {
      try {
        const loads = await verifyImageLoads(ipfsUrl, timeout);
        return loads ? ipfsUrl : null;
      } catch {
        // 에러 발생 시 조용히 null 반환
        return null;
      }
    }
    // 로컬 파일 경로나 일반 HTTP URL은 조용히 무시 (에러 로그 제거)
    return null;
  }
  
  // 캐시 확인 (검증 없이 바로 반환 - 성능 최적화)
  if (useCache) {
    const cached = getCachedImage(hash);
    if (cached) {
      // 캐시된 URL을 바로 반환 (검증은 브라우저의 onError로 처리)
      // 검증을 제거하여 성능 향상 - NFTImage 컴포넌트의 onError가 처리
      return cached;
    }
  }
  
  // 최적화된 게이트웨이 순서로 시도
  const gateways = getOptimizedGatewayOrder();
  
  // 빠른 HEAD 요청으로 먼저 확인 (이미지 로드보다 빠름)
  const quickCheckPromises = gateways.slice(0, 3).map(async (gateway) => {
    const url = `${gateway}${hash}`;
    const startTime = Date.now();
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000); // 2초로 단축
      
      // CORS/429 에러를 조용히 처리
      let response: Response | null = null;
      try {
        response = await fetch(url, {
          method: 'HEAD',
          signal: controller.signal,
          mode: 'cors',
          credentials: 'omit',
        });
      } catch (e) {
        // 모든 에러 조용히 처리
        response = null;
      }
      
      clearTimeout(timeoutId);
      const responseTime = Date.now() - startTime;
      
      if (response && response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.startsWith('image/')) {
          updateGatewayStats(gateway, true, responseTime);
          if (useCache) {
            setCachedImage(hash, url);
          }
          return url;
        }
      }
      updateGatewayStats(gateway, false, responseTime);
    } catch (e) {
      // 모든 에러 조용히 처리 (CORS, 500, 네트워크 에러 등)
      const responseTime = Date.now() - startTime;
      updateGatewayStats(gateway, false, responseTime);
    }
    
    return null;
  });
  
  // 빠른 HEAD 요청 결과 확인
  const quickResults = await Promise.allSettled(quickCheckPromises);
  for (const result of quickResults) {
    if (result.status === 'fulfilled' && result.value) {
      return result.value;
    }
  }
  
  // HEAD 실패 시 첫 번째 게이트웨이 URL 반환 (브라우저가 직접 로드 시도)
  const fallbackUrl = `${gateways[0]}${hash}`;
  if (useCache) {
    setCachedImage(hash, fallbackUrl);
  }
  return fallbackUrl;
}

// IPFS 메타데이터 가져오기
export async function getIPFSMetadata(ipfsUrl: string, options?: {
  timeout?: number;
  useCache?: boolean;
}): Promise<any | null> {
  const { timeout = 20000, useCache = true } = options || {}; // 타임아웃 20초로 증가
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isDev = typeof window !== 'undefined' && typeof (import.meta as any) !== 'undefined' && !!(import.meta as any).env?.DEV;
  
  const hash = extractIPFSHash(ipfsUrl);
  
  if (!hash) {
    // IPFS URL이 아니면 HTTP로 직접 가져오기
    if (ipfsUrl.startsWith('http://') || ipfsUrl.startsWith('https://')) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        let response: Response | null = null;
        try {
          response = await fetch(ipfsUrl, {
            signal: controller.signal,
            headers: { 'Accept': 'application/json' },
            mode: 'cors',
            credentials: 'omit',
          });
          clearTimeout(timeoutId);
        } catch (e) {
          clearTimeout(timeoutId);
          return null;
        }
        
        if (!response || !response.ok) {
          return null;
        }
        
        if (response.ok) {
          return await response.json();
        }
      } catch (e) {
        return null;
      }
    }
    return null;
  }
  
  // 캐시 확인
  if (useCache) {
    const cached = metadataCache.get(hash);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
  }
  
  // 게이트웨이에서 메타데이터 가져오기
  const gateways = getOptimizedGatewayOrder();
  
  for (let i = 0; i < gateways.length; i++) {
    const gateway = gateways[i];
    const url = `${gateway}${hash}`;
    const startTime = Date.now();
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      let response: Response | null = null;
      try {
        // CORS 문제 해결: no-cors 모드도 시도
        response = await fetch(url, {
          signal: controller.signal,
          headers: { 
            'Accept': 'application/json, text/plain, */*',
          },
          mode: 'cors',
          credentials: 'omit',
          cache: 'no-cache',
        });
        clearTimeout(timeoutId);
      } catch (e: any) {
        clearTimeout(timeoutId);
        const responseTime = Date.now() - startTime;
        // CORS 에러인 경우 no-cors로 재시도
        if (e?.message?.includes('CORS') || e?.name === 'TypeError') {
          try {
            await fetch(url, {
              signal: controller.signal,
              mode: 'no-cors',
              cache: 'no-cache',
            });
          } catch (noCorsError) {
            // Silent fail
          }
        }
        updateGatewayStats(gateway, false, responseTime);
        continue;
      }
      
      const responseTime = Date.now() - startTime;
      
      if (!response || !response.ok) {
        updateGatewayStats(gateway, false, responseTime);
        continue;
      }
      
      if (response.ok) {
        // JSON 또는 텍스트 모두 시도
        try {
          const text = await response.text();
          
          let data: any;
          try {
            data = JSON.parse(text);
          } catch (parseError) {
            // JSON 파싱 실패 시 텍스트로 처리
            // 텍스트가 IPFS 해시인 경우도 있음
            if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
              // 다시 시도
              data = JSON.parse(text.trim());
            } else {
              throw parseError;
            }
          }
          
          updateGatewayStats(gateway, true, responseTime);
          
          // 캐시에 저장
          if (useCache && data) {
            metadataCache.set(hash, { data, timestamp: Date.now() });
          }
          
          return data;
        } catch (parseError: any) {
          if (isDev) {
            // eslint-disable-next-line no-console
            console.error(`[getIPFSMetadata] Failed to parse response from ${gateway}:`, parseError?.message || parseError);
          }
          continue;
        }
      }
      
      updateGatewayStats(gateway, false, responseTime);
    } catch (e: any) {
      const responseTime = Date.now() - startTime;
      updateGatewayStats(gateway, false, responseTime);
      continue;
    }
  }
  
  if (isDev) {
    // eslint-disable-next-line no-console
    console.error(`[getIPFSMetadata] ❌ All gateways failed for hash: ${hash}`);
  }
  return null;
}

// IPFS URL을 HTTP 게이트웨이 URL로 변환 (빠른 변환, 검증 없음)
export function resolveIPFS(url: string, preferredGateway?: string): string {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  
  const hash = extractIPFSHash(url);
  if (!hash) return url;
  
  const gateway = preferredGateway || IPFS_GATEWAYS[0];
  return `${gateway}${hash}`;
}

// 캐시 초기화 (필요시)
export function clearCache() {
  imageCache.clear();
  metadataCache.clear();
}

// 게이트웨이 통계 가져오기
export function getGatewayStats() {
  return Object.fromEntries(gatewayStats);
}

// CDN 상태 정보
export function getCDNStatus() {
  return {
    imageCacheSize: imageCache.size,
    metadataCacheSize: metadataCache.size,
    gatewayStats: getGatewayStats(),
  };
}

