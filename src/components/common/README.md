# 공통 컴포넌트

모든 페이지에서 동일한 규칙을 적용하기 위한 공통 컴포넌트들입니다.

## NFTImage

모든 페이지에서 동일한 방식으로 NFT 이미지를 표시합니다.

```tsx
import { NFTImage } from '../common/NFTImage';

<NFTImage src={nft.image} alt={nft.name} className="..." />
```

### 특징

- IPFS CDN 자동 적용
- Placeholder 자동 적용
- 에러 처리 자동화

## 공통 훅

### useNFTData
NFT 데이터를 로드하는 공통 훅입니다.

### useNFTFilter
NFT 필터링 로직을 제공하는 공통 훅입니다.
