package com.koktelo.media;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

/** PostgreSQL media 행(V5): 사진 정보 · 소유자 · GridFS 키. 바이트는 MongoDB에 있다(1-Pager 020). */
@Repository
public class MediaStore {

    /** 공개 중인 글에 붙은 사진만 조회한다. */
    private static final String VISIBLE = """
            SELECT m.storage_key, m.content_type FROM koktelo.media m
            WHERE m.id = :id AND m.state = 'attached'
              AND EXISTS (SELECT 1 FROM koktelo.posts p
                          WHERE p.image_media_id = m.id AND NOT p.hidden AND p.deleted_at IS NULL)
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public MediaStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Long insert(Long uploaderId, String storageKey, String contentType, int sizeBytes) {
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update("INSERT INTO koktelo.media (uploader_id, storage_key, content_type, size_bytes) "
                        + "VALUES (:uploader, :key, :type, :size)",
                new MapSqlParameterSource("uploader", uploaderId).addValue("key", storageKey)
                        .addValue("type", contentType).addValue("size", sizeBytes),
                keys, new String[] {"id"});
        return keys.getKeyAs(Long.class);
    }

    public Optional<Visible> findVisible(Long id) {
        return findPhoto(VISIBLE, id);
    }

    /** 관리자용 조회. 정리 작업이 선점한 사진은 제외한다. */
    public Optional<Visible> findForAdmin(Long id) {
        return findPhoto("SELECT storage_key, content_type FROM koktelo.media WHERE id = :id AND state <> 'deleting'",
                id);
    }

    private Optional<Visible> findPhoto(String sql, Long id) {
        return jdbc.query(sql, new MapSqlParameterSource("id", id),
                (rs, rowNum) -> new Visible(rs.getString("storage_key"), rs.getString("content_type")))
                .stream().findFirst();
    }

    /** 작성자가 올린 미첨부 사진을 글에 붙인다. */
    public boolean attach(Long mediaId, Long uploaderId, Instant now) {
        return jdbc.update("""
                UPDATE koktelo.media SET state = 'attached', state_changed_at = :now
                WHERE id = :id AND uploader_id = :uploader AND state = 'pending'
                """, new MapSqlParameterSource("id", mediaId)
                        .addValue("uploader", uploaderId).addValue("now", Timestamp.from(now))) > 0;
    }

    public void detach(Long mediaId, Instant now) {
        jdbc.update("""
                UPDATE koktelo.media SET state = 'pending', state_changed_at = :now
                WHERE id = :id AND state = 'attached'
                """, new MapSqlParameterSource("id", mediaId).addValue("now", Timestamp.from(now)));
    }

    /** 오래된 미첨부 사진과 만료된 선점을 다시 잡는다. 첨부 중에 잠긴 행은 건너뛴다. */
    public List<Claimed> claimForCleanup(Instant pendingBefore, Instant deletingBefore, Instant now, int limit) {
        return jdbc.query("""
                        UPDATE koktelo.media m SET state = 'deleting', state_changed_at = :now
                        WHERE m.id IN (
                                SELECT c.id FROM koktelo.media c
                                WHERE ((c.state = 'pending' AND c.state_changed_at < :pendingBefore)
                                    OR (c.state = 'deleting' AND c.state_changed_at < :deletingBefore))
                                  AND NOT EXISTS (SELECT 1 FROM koktelo.reports r WHERE r.snapshot_media_id = c.id)
                                ORDER BY c.state_changed_at
                                LIMIT :limit
                                FOR UPDATE SKIP LOCKED)
                          AND m.state IN ('pending', 'deleting')
                        RETURNING m.id, m.storage_key
                        """,
                new MapSqlParameterSource("pendingBefore", Timestamp.from(pendingBefore))
                        .addValue("deletingBefore", Timestamp.from(deletingBefore))
                        .addValue("now", Timestamp.from(now)).addValue("limit", limit),
                (rs, rowNum) -> new Claimed(rs.getLong("id"), rs.getString("storage_key")));
    }

    /** 원본 삭제가 끝난 선점 행을 지운다. */
    public boolean deleteClaimed(Long id) {
        return jdbc.update("DELETE FROM koktelo.media WHERE id = :id AND state = 'deleting'",
                new MapSqlParameterSource("id", id)) > 0;
    }

    public record Visible(String storageKey, String contentType) {
    }

    public record Claimed(Long id, String storageKey) {
    }
}
