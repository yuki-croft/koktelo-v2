-- 1-Pager 027: 사진 상태(pending · attached · deleting)와 첨부 유일성.
-- 배포 전 운영 DB에서 다음 조회가 0행인지 확인한다(같은 사진을 여러 글이 씀). 0행이 아니면 아래 유니크 인덱스가 실패한다.
--   SELECT image_media_id, count(*) FROM koktelo.posts
--   WHERE image_media_id IS NOT NULL GROUP BY image_media_id HAVING count(*) > 1;

ALTER TABLE koktelo.media
    ADD COLUMN state            VARCHAR(16) NOT NULL DEFAULT 'pending',
    ADD COLUMN state_changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD CONSTRAINT ck_media_state CHECK (state IN ('pending', 'attached', 'deleting'));

-- 글이 참조하는 사진은 attached, 나머지는 올린 시각부터 24시간 유예
UPDATE koktelo.media m
SET state = CASE WHEN EXISTS (SELECT 1 FROM koktelo.posts p WHERE p.image_media_id = m.id)
                 THEN 'attached' ELSE 'pending' END,
    state_changed_at = m.created_at;

CREATE UNIQUE INDEX uk_posts_image_media ON koktelo.posts (image_media_id) WHERE image_media_id IS NOT NULL;
CREATE INDEX idx_media_cleanup ON koktelo.media (state, state_changed_at) WHERE state <> 'attached';
