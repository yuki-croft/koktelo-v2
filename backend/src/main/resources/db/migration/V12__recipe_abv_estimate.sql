-- 유저 레시피 도수 자동 계산(1-Pager 017). 작성자가 도수를 비워 두면 저장 뒤 EXAONE이 재료 · 분량으로 계산한다.
-- abv_state: none(작성자가 적음 · 계산 안 함) · pending(계산 대기) · done(계산함, abv_estimated = true) · failed(3번 실패)
ALTER TABLE koktelo.post_recipes
    ADD COLUMN abv_estimated  BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN abv_state      VARCHAR(10) NOT NULL DEFAULT 'none',
    ADD COLUMN abv_attempts   INT         NOT NULL DEFAULT 0,
    ADD COLUMN abv_updated_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_post_recipes_abv_state CHECK (abv_state IN ('none', 'pending', 'done', 'failed'));

-- 이미 도수 없이 올라온 레시피도 계산 대상으로 둔다
UPDATE koktelo.post_recipes SET abv_state = 'pending' WHERE abv IS NULL;

CREATE INDEX idx_post_recipes_abv_pending ON koktelo.post_recipes (abv_updated_at NULLS FIRST)
    WHERE abv_state = 'pending';
