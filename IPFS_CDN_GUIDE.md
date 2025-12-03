# 🌐 IPFS CDN 시스템

IPFS에서 이미지와 메타데이터를 효율적으로 가져오는 CDN 시스템입니다.

## 주요 기능

- **다중 게이트웨이 지원**: 6개의 IPFS 게이트웨이를 자동으로 시도 (fallback)
- **메모리 캐싱**: 브라우저 세션 동안 이미지/메타데이터 캐싱 (1시간 TTL)
- **병렬 로딩**: 여러 게이트웨이를 동시에 시도하여 최적의 속도 제공

## 사용 방법

### IPFS 이미지 컴포넌트 사용 (권장)

```tsx
import { IPFSImage } from './components/IPFSImage';

<IPFSImage
  src="ipfs://QmYourHashHere"
  alt="My NFT"
  className="w-full h-auto"
  fallback="/default-image.png"
/>
```

### 직접 유틸리티 함수 사용

```tsx
import { getIPFSImageUrl, getIPFSMetadata } from './utils/ipfsCDN';

const imageUrl = await getIPFSImageUrl('ipfs://QmYourHashHere', {
  timeout: 8000,
  useCache: true,
});

const metadata = await getIPFSMetadata('ipfs://QmYourHashHere', {
  timeout: 10000,
  useCache: true,
});
```

### 빠른 URL 변환 (검증 없음)

```tsx
import { resolveIPFS } from './utils/ipfsCDN';

const httpUrl = resolveIPFS('ipfs://QmYourHashHere');
```

## IPFS URL 형식 지원

- `ipfs://QmYourHashHere`
- `ipfs://ipfs/QmYourHashHere`
- `ipfs/QmYourHashHere`
- `https://gateway.pinata.cloud/ipfs/QmYourHashHere`
- `QmYourHashHere` (해시만)

## 게이트웨이 목록

1. Pinata (`gateway.pinata.cloud`) - 가장 안정적
2. Cloudflare (`cloudflare-ipfs.com`) - 빠름, CDN 지원
3. 4EVERLAND (`4everland.io`) - Web3 전용
4. dweb.link (`dweb.link`) - Protocol Labs 공식
5. IPFS.io (`ipfs.io`) - IPFS 공식 (fallback)
6. Gateway.ipfs.io (`gateway.ipfs.io`) - IPFS Gateway 대체

## API 레퍼런스

### `getIPFSImageUrl(ipfsUrl, options?)`
IPFS 이미지 URL을 HTTP 게이트웨이 URL로 변환하고 검증합니다.

### `getIPFSMetadata(ipfsUrl, options?)`
IPFS에서 JSON 메타데이터를 가져옵니다.

### `resolveIPFS(url, preferredGateway?)`
IPFS URL을 HTTP 게이트웨이 URL로 빠르게 변환합니다 (검증 없음).

### `clearCache()`
모든 캐시를 초기화합니다.

---

**Built for HODL.wiki** 💎
