# IPFS 데이터 완전 통합 가이드

## 목표
모든 서비스 페이지의 요소를 IPFS에서 불러온 데이터로 채우고, CDN 캐싱을 활용합니다.

## 완료된 작업 ✅

### 1. IPFS CDN 시스템
- `src/utils/ipfsCDN.ts` - 다중 게이트웨이, 캐싱 (1시간 TTL)
- `src/components/common/NFTImage.tsx` - 공통 이미지 컴포넌트
- `src/hooks/useIPFSData.ts` - IPFS 데이터 로딩 훅
- `src/utils/nftLoader.ts` - NFT 로더 유틸리티

### 2. ProjectPage.tsx 개선
- ✅ IPFS CDN import 추가
- ✅ NFTImage 컴포넌트 사용
- ✅ 하드코딩된 projectData 제거
- ✅ getIPFSImageUrl 사용 (캐싱 활성화)

## 진행 중 ⚠️

### ProjectPage.tsx
- ⚠️ Mock 데이터 생성 로직 제거 필요
- ⚠️ 실제 컨트랙트에서 totalSupply까지 모든 NFT 로드
- ⚠️ 스크롤 시 동적 로드 개선

### 다른 페이지들
- MainPage.tsx
- CollectionListPage.tsx
- WikiMainPage.tsx
- MyPage.tsx

## 핵심 규칙

1. **하드코딩 금지**: 모든 데이터는 실제 컨트랙트/IPFS에서 가져오기
2. **IPFS CDN 사용**: `getIPFSImageUrl(url, { useCache: true })`
3. **공통 컴포넌트**: `<NFTImage src={ipfsUrl} />` 사용
4. **CDN 캐싱**: 한번 로드한 이미지는 자동 캐싱 (1시간)

## 사용법

### 이미지 로드
```tsx
import { NFTImage } from './common/NFTImage';
<NFTImage src={ipfsUrl} alt="NFT" className="..." />
```

### IPFS URL 직접 로드
```tsx
import { getIPFSImageUrl } from '../utils/ipfsCDN';
const url = await getIPFSImageUrl(ipfsUrl, { useCache: true });
```

