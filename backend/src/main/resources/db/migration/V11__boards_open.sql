-- 관리자가 게시판을 이어서 추가한다(1-Pager 017). 키를 recipes · questions로 묶던 제약을 풀고,
-- 게시판 종류(recipe: 재료 · 조주법 · 도감 등록 / general: 제목 · 본문 · 사진)를 둔다.
ALTER TABLE koktelo.boards DROP CONSTRAINT ck_boards_key;
ALTER TABLE koktelo.boards ADD COLUMN kind VARCHAR(10) NOT NULL DEFAULT 'general';
UPDATE koktelo.boards SET kind = 'recipe' WHERE key = 'recipes';
ALTER TABLE koktelo.boards ADD CONSTRAINT ck_boards_kind CHECK (kind IN ('recipe', 'general'));
ALTER TABLE koktelo.boards ADD CONSTRAINT ck_boards_key CHECK (key ~ '^[a-z][a-z0-9-]{1,19}$');
