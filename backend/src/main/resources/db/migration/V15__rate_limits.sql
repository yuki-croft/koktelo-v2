-- 요청 한도 카운터(1-Pager 021). 고정 창마다 (키 해시, 창 시작) 한 행.
-- 키는 "규칙:식별자"의 SHA-256 16진 문자열이라 IP · 사용자 ID 원문을 저장하지 않는다.
CREATE TABLE koktelo.rate_limit_hits (
    bucket_key   CHAR(64)    NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    hits         INTEGER     NOT NULL DEFAULT 1,
    PRIMARY KEY (bucket_key, window_start)
);

CREATE INDEX idx_rate_limit_hits_window ON koktelo.rate_limit_hits (window_start);

-- 다른 테이블과 같이 Supabase 공개 API(PostgREST)에서 막는다
ALTER TABLE koktelo.rate_limit_hits ENABLE ROW LEVEL SECURITY;
