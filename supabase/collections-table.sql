-- Collections 테이블 생성
-- 컨트랙트 기본 정보를 저장하는 테이블

CREATE TABLE IF NOT EXISTS collections (
    id BIGSERIAL PRIMARY KEY,
    contract_address TEXT NOT NULL UNIQUE,
    blockchain TEXT NOT NULL CHECK (blockchain IN ('ethereum', 'kaia', 'terra', 'zora')),
    name TEXT,
    symbol TEXT,
    total_supply INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_collections_contract_address ON collections(contract_address);
CREATE INDEX IF NOT EXISTS idx_collections_blockchain ON collections(blockchain);

-- updated_at 자동 업데이트를 위한 트리거 함수
CREATE OR REPLACE FUNCTION update_collections_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- updated_at 트리거 생성
DROP TRIGGER IF EXISTS update_collections_updated_at ON collections;
CREATE TRIGGER update_collections_updated_at
    BEFORE UPDATE ON collections
    FOR EACH ROW
    EXECUTE FUNCTION update_collections_updated_at_column();

-- RLS (Row Level Security) 정책 설정
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;

-- 읽기: 모든 사용자가 읽을 수 있음
CREATE POLICY "Allow public read access" ON collections
    FOR SELECT
    USING (true);

-- 참고: Service Role Key는 RLS를 우회하므로 별도 쓰기 정책이 필요 없습니다.
-- Admin 클라이언트로 접근하는 경우 RLS가 적용되지 않습니다.






