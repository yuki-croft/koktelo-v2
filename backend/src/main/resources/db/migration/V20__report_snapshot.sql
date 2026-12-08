-- 1-Pager 028: 신고 접수 당시 글 스냅샷(제목 · 본문 · 레시피 · 사진). 처리 후 90일이 지나면 비운다.
ALTER TABLE koktelo.reports
    ADD COLUMN post_snapshot      JSONB,
    ADD COLUMN snapshot_media_id  BIGINT REFERENCES koktelo.media (id) ON DELETE SET NULL,
    ADD COLUMN snapshot_purged_at TIMESTAMPTZ;

CREATE INDEX idx_reports_snapshot_media ON koktelo.reports (snapshot_media_id) WHERE snapshot_media_id IS NOT NULL;
CREATE INDEX idx_reports_open_post ON koktelo.reports (post_id) WHERE state = 'open';
