# IPFS 데이터 통합 가이드

## 목표
모든 서비스 페이지의 요소를 IPFS에서 불러온 데이터로 채우고, CDN 캐싱을 활용하여 빠르게 로드합니다.

## 완료된 작업

### 1. IPFS CDN 시스템 구축 ✅
- `src/utils/ipfsCDN.ts` - IPFS CDN 유틸리티
- 다중 게이트웨이 지원
- 메모리 캐싱 (1시간 TTL)
- 성능 최적화 (병렬 로딩, 게이트웨이 순서 최적화)

### 2. 공통 컴포넌트 및 훅 생성 ✅
- `src/components/common/NFTImage.tsx` - 공통 NFT 이미지 컴포넌트
- `src/hooks/useIPFSData.ts` - IPFS 데이터 로딩 훅
- `src/components/common/IPFSImageWrapper.tsx` - IPFS 이미지 래퍼

## 진행 중인 작업

### ProjectPage.tsx
- ❌ 하드코딩된 projectData 제거 필요
- ❌ Mock NFT 생성 로직을 실제 컨트랙트 데이터 로딩으로 변경 필요
- ✅ IPFS 이미지 로딩 (일부 구현됨)
- ⚠️ totalSupply까지 모든 NFT를 스크롤로 로드하는 로직 개선 필요

### 다른 페이지들
- MainPage.tsx - 하드코딩된 데이터 제거 필요
- CollectionListPage.tsx - 하드코딩된 데이터 제거 필요
- WikiMainPage.tsx - 하드코딩된 이미지 URL 제거 필요
- MyPage.tsx - Mock 데이터 제거 필요

## 해결 방법

### 모든 페이지에서 적용할 규칙
1. **하드코딩 제거**: 모든 Mock 데이터, 하드코딩된 이미지/URL 제거
2. **IPFS 우선**: 실제 컨트랙트에서 IPFS URL 가져오기
3. **CDN 활용**: `getIPFSImageUrl` 사용 (캐싱 자동 활성화)
4. **공통 컴포넌트**: `NFTImage` 컴포넌트 사용으로 통일

## 진행 계획
1. ProjectPage 완전 재작성 (가장 중요)
2. 다른 페이지들 점진적 개선
3. 모든 이미지를 IPFS CDN으로 통일

