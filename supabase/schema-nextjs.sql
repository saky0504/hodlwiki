-- HODL.wiki Supabase Schema (Next.js Version)
-- NFT 데이터를 저장하기 위한 테이블 구조
-- 요구사항에 맞춘 버전: uuid primary key, integer token_id

-- NFT 테이블
CREATE TABLE IF NOT EXISTS nfts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_address TEXT NOT NULL,
    token_id INTEGER NOT NULL,
    name TEXT,
    image_url TEXT,
    metadata JSONB,
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint: 하나의 컨트랙트 주소와 토큰 ID 조합은 유일해야 함
    UNIQUE(contract_address, token_id)
);

-- 인덱스 생성 (검색 성능 향상)
CREATE INDEX IF NOT EXISTS idx_nfts_contract_address ON nfts(contract_address);
CREATE INDEX IF NOT EXISTS idx_nfts_token_id ON nfts(token_id);
CREATE INDEX IF NOT EXISTS idx_nfts_contract_token ON nfts(contract_address, token_id);
CREATE INDEX IF NOT EXISTS idx_nfts_last_updated ON nfts(last_updated DESC);

-- JSONB 인덱스 (metadata 검색용)
CREATE INDEX IF NOT EXISTS idx_nfts_metadata_gin ON nfts USING GIN(metadata);

-- last_updated 자동 업데이트를 위한 트리거 함수
CREATE OR REPLACE FUNCTION update_last_updated_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- last_updated 트리거 생성
DROP TRIGGER IF EXISTS update_nfts_last_updated ON nfts;
CREATE TRIGGER update_nfts_last_updated
    BEFORE UPDATE ON nfts
    FOR EACH ROW
    EXECUTE FUNCTION update_last_updated_column();

-- RLS (Row Level Security) 정책 설정
ALTER TABLE nfts ENABLE ROW LEVEL SECURITY;

-- 읽기: 모든 사용자가 읽을 수 있음
CREATE POLICY "Allow public read access" ON nfts
    FOR SELECT
    USING (true);

-- 참고: Service Role Key는 RLS를 우회하므로 별도 쓰기 정책이 필요 없습니다.
-- Admin 클라이언트로 접근하는 경우 RLS가 적용되지 않습니다.

