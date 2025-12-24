-- HODL.wiki Supabase Schema
-- NFT 데이터를 저장하기 위한 테이블 구조

-- NFT 테이블
CREATE TABLE IF NOT EXISTS nfts (
    id BIGSERIAL PRIMARY KEY,
    contract_address TEXT NOT NULL,
    token_id TEXT NOT NULL,
    name TEXT,
    description TEXT,
    image TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint: 하나의 컨트랙트 주소와 토큰 ID 조합은 유일해야 함
    UNIQUE(contract_address, token_id)
);

-- 인덱스 생성 (검색 성능 향상)
CREATE INDEX IF NOT EXISTS idx_nfts_contract_address ON nfts(contract_address);
CREATE INDEX IF NOT EXISTS idx_nfts_token_id ON nfts(token_id);
CREATE INDEX IF NOT EXISTS idx_nfts_contract_token ON nfts(contract_address, token_id);
CREATE INDEX IF NOT EXISTS idx_nfts_updated_at ON nfts(updated_at DESC);

-- JSONB 인덱스 (metadata 검색용)
CREATE INDEX IF NOT EXISTS idx_nfts_metadata_gin ON nfts USING GIN(metadata);

-- updated_at 자동 업데이트를 위한 트리거 함수
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- updated_at 트리거 생성
DROP TRIGGER IF EXISTS update_nfts_updated_at ON nfts;
CREATE TRIGGER update_nfts_updated_at
    BEFORE UPDATE ON nfts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- RLS (Row Level Security) 정책 설정
ALTER TABLE nfts ENABLE ROW LEVEL SECURITY;

-- 읽기: 모든 사용자가 읽을 수 있음
CREATE POLICY "Allow public read access" ON nfts
    FOR SELECT
    USING (true);

-- 쓰기: 서비스 역할만 쓸 수 있음 (배치 작업용)
-- 참고: 실제 서비스 역할 키는 Supabase 대시보드에서 관리됨

-- 댓글/메모: 위 주석은 일반적으로 서비스 역할은 RLS를 우회하므로 별도 정책이 필요 없음
-- 만약 서비스 역할 키가 아닌 anon 키로 쓰기를 원한다면 아래 정책을 추가:
-- CREATE POLICY "Allow service role write access" ON nfts
--     FOR INSERT
--     WITH CHECK (true);
-- CREATE POLICY "Allow service role update access" ON nfts
--     FOR UPDATE
--     USING (true);

-- Collections 테이블 (컨트랙트 정보 저장)
CREATE TABLE IF NOT EXISTS collections (
    id BIGSERIAL PRIMARY KEY,
    contract_address TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    symbol TEXT,
    total_supply INTEGER DEFAULT 0,
    blockchain TEXT NOT NULL CHECK (blockchain IN ('ethereum', 'kaia', 'terra', 'zora')),
    image_url TEXT,
    description TEXT,
    floor_price NUMERIC(20, 8) DEFAULT 0,
    volume_24h NUMERIC(20, 8) DEFAULT 0,
    change_24h NUMERIC(10, 4) DEFAULT 0,
    listed_count INTEGER DEFAULT 0,
    owners INTEGER,
    dormant_days INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Collections 인덱스
CREATE INDEX IF NOT EXISTS idx_collections_contract_address ON collections(contract_address);
CREATE INDEX IF NOT EXISTS idx_collections_blockchain ON collections(blockchain);
CREATE INDEX IF NOT EXISTS idx_collections_updated_at ON collections(updated_at DESC);

-- Collections updated_at 자동 업데이트 트리거
DROP TRIGGER IF EXISTS update_collections_updated_at ON collections;
CREATE TRIGGER update_collections_updated_at
    BEFORE UPDATE ON collections
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Collections RLS 정책
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;

-- 읽기: 모든 사용자가 읽을 수 있음
CREATE POLICY "Allow public read access" ON collections
    FOR SELECT
    USING (true);

