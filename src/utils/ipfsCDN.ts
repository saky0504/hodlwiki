/**
 * IPFS CDN 유틸리티
 * 
 * IPFS에서 이미지와 메타데이터를 효율적으로 가져오는 CDN 시스템
 * - 다중 게이트웨이 지원 (fallback)
 * - 메모리 캐싱
 * - 성능 최적화
 * - 이미지 검증
 */

// IPFS 게이트웨이 목록 (성능 순서로 정렬)
const IPFS_GATEWAYS = [
  'https://gateway.pinata.cloud/ipfs/',     // 1. Pinata (가장 안정적, 빠름)
  'https://cloudflare-ipfs.com/ipfs/',      // 2. Cloudflare (빠름, CDN)
  'https://4everland.io/ipfs/',             // 3. 4EVERLAND (Web3 전용)
  'https://dweb.link/ipfs/',                // 4. Protocol Labs dweb.link
  'https://ipfs.io/ipfs/',                  // 5. IPFS 공식 (느림, fallback)
  'https://gateway.ipfs.io/ipfs/',          // 6. IPFS Gateway (대체)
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

// 이미지 로드 검증
async function verifyImageLoads(url: string, timeout: number = 8000): Promise<boolean> {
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
    
    // CORS 설정
    if (url.startsWith('http://') || url.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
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
  const { timeout = 8000, useCache = true } = options || {};
  
  // IPFS 해시 추출
  const hash = extractIPFSHash(ipfsUrl);
  if (!hash) {
    // IPFS URL이 아니면 그대로 반환 (HTTP/HTTPS URL인 경우)
    if (ipfsUrl.startsWith('http://') || ipfsUrl.startsWith('https://') || ipfsUrl.startsWith('data:')) {
      const loads = await verifyImageLoads(ipfsUrl, timeout);
      return loads ? ipfsUrl : null;
    }
    return null;
  }
  
  // 캐시 확인
  if (useCache) {
    const cached = getCachedImage(hash);
    if (cached) {
      // 캐시된 URL이 여전히 유효한지 확인
      const stillValid = await verifyImageLoads(cached, 3000);
      if (stillValid) {
        return cached;
      }
      // 캐시 무효화
      imageCache.delete(hash);
    }
  }
  
  // 최적화된 게이트웨이 순서로 시도
  const gateways = getOptimizedGatewayOrder();
  
  // 병렬로 시도 (더 빠름)
  const promises = gateways.map(async (gateway) => {
    const url = `${gateway}${hash}`;
    const startTime = Date.now();
    
    try {
      const loads = await verifyImageLoads(url, timeout);
      const responseTime = Date.now() - startTime;
      
      updateGatewayStats(gateway, loads, responseTime);
      
      if (loads) {
        // 캐시에 저장
        if (useCache) {
          setCachedImage(hash, url);
        }
        return url;
      }
    } catch (e) {
      const responseTime = Date.now() - startTime;
      updateGatewayStats(gateway, false, responseTime);
    }
    
    return null;
  });
  
  // 첫 번째 성공한 결과 반환
  const results = await Promise.allSettled(promises);
  for (const result of results) {
    if (result.status === 'fulfilled' && result.value) {
      return result.value;
    }
  }
  
  return null;
}

// IPFS 메타데이터 가져오기
export async function getIPFSMetadata(ipfsUrl: string, options?: {
  timeout?: number;
  useCache?: boolean;
}): Promise<any | null> {
  const { timeout = 10000, useCache = true } = options || {};
  
  const hash = extractIPFSHash(ipfsUrl);
  if (!hash) {
    // IPFS URL이 아니면 HTTP로 직접 가져오기
    if (ipfsUrl.startsWith('http://') || ipfsUrl.startsWith('https://')) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        const response = await fetch(ipfsUrl, {
          signal: controller.signal,
          headers: { 'Accept': 'application/json' },
          mode: 'cors',
          credentials: 'omit',
        });
        
        clearTimeout(timeoutId);
        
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
  
  for (const gateway of gateways) {
    const url = `${gateway}${hash}`;
    const startTime = Date.now();
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
        mode: 'cors',
        credentials: 'omit',
      });
      
      clearTimeout(timeoutId);
      const responseTime = Date.now() - startTime;
      
      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await response.json();
          
          updateGatewayStats(gateway, true, responseTime);
          
          // 캐시에 저장
          if (useCache && data) {
            metadataCache.set(hash, { data, timestamp: Date.now() });
          }
          
          return data;
        }
      }
      
      updateGatewayStats(gateway, false, responseTime);
    } catch (e) {
      const responseTime = Date.now() - startTime;
      updateGatewayStats(gateway, false, responseTime);
      continue;
    }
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

