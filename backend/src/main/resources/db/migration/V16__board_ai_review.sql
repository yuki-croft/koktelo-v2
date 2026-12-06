-- 2차 욕설 점검: 하루 2번 AI가 게시판 전체를 본다(1-Pager 022 §3).
-- ai_reviewed_at 이후에 고쳐진(updated_at이 더 늦은) 글 · 댓글만 다시 본다. 실패한 글은 ai_review_tried_at으로 뒤로 민다.
ALTER TABLE koktelo.posts ADD COLUMN ai_reviewed_at TIMESTAMPTZ;
ALTER TABLE koktelo.posts ADD COLUMN ai_review_tried_at TIMESTAMPTZ;
ALTER TABLE koktelo.comments ADD COLUMN ai_reviewed_at TIMESTAMPTZ;

CREATE INDEX idx_posts_ai_review ON koktelo.posts (ai_review_tried_at NULLS FIRST, id) WHERE deleted_at IS NULL;
CREATE INDEX idx_comments_ai_review ON koktelo.comments (post_id) WHERE deleted_at IS NULL AND ai_reviewed_at IS NULL;

-- 1-Pager 018 방식으로 이미 AI 검사가 끝난 레시피 글은 검사한 것으로 친다
UPDATE koktelo.posts p SET ai_reviewed_at = now()
FROM koktelo.post_recipes r
WHERE r.post_id = p.id AND r.censor_state IN ('clean', 'masked');

-- 여러 서버가 같은 예약 작업을 동시에 돌지 않게 하는 실행 표시
CREATE TABLE koktelo.job_runs (
    name        VARCHAR(60) PRIMARY KEY,
    started_at  TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ
);

ALTER TABLE koktelo.job_runs ENABLE ROW LEVEL SECURITY;
