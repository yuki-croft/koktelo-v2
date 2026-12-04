-- 민원 통계 의견 그룹화 작업 상태(1-Pager 013 B1). 기존 행은 기본값(시도 0회)으로 채워진다.
ALTER TABLE koktelo.support_tickets
    ADD COLUMN classify_attempts   INT NOT NULL DEFAULT 0,
    ADD COLUMN classify_updated_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_support_tickets_classify_attempts CHECK (classify_attempts >= 0);

CREATE INDEX idx_support_tickets_classify_pending ON koktelo.support_tickets (created_at)
    WHERE classify_attempts < 3;
