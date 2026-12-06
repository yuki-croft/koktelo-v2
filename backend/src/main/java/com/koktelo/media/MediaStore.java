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

    /** 숨김 · 삭제된 글에만 붙어 있는 사진은 공개하지 않는다. 아직 어느 글에도 붙지 않은 사진은 공개한다(미리보기). */
    private static final String VISIBLE = """
            SELECT m.storage_key, m.content_type FROM koktelo.media m
            WHERE m.id = :id
              AND NOT EXISTS (SELECT 1 FROM koktelo.posts p
                              WHERE p.image_media_id = m.id AND (p.hidden OR p.deleted_at IS NOT NULL))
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
        return jdbc.query(VISIBLE, new MapSqlParameterSource("id", id),
                (rs, rowNum) -> new Visible(rs.getString("storage_key"), rs.getString("content_type")))
                .stream().findFirst();
    }

    /** 올린 지 오래됐는데 어느 글에도 붙지 않은 사진(정리 대상). */
    public List<Orphan> orphans(Instant olderThan, int limit) {
        return jdbc.query("""
                        SELECT m.id, m.storage_key FROM koktelo.media m
                        WHERE m.created_at < :before
                          AND NOT EXISTS (SELECT 1 FROM koktelo.posts p WHERE p.image_media_id = m.id)
                        ORDER BY m.created_at LIMIT :limit
                        """,
                new MapSqlParameterSource("before", Timestamp.from(olderThan)).addValue("limit", limit),
                (rs, rowNum) -> new Orphan(rs.getLong("id"), rs.getString("storage_key")));
    }

    /** 정리 직전에 다시 확인한다 — 그사이 글에 붙었으면 지우지 않는다. */
    public boolean deleteIfOrphan(Long id) {
        return jdbc.update("DELETE FROM koktelo.media m WHERE m.id = :id "
                        + "AND NOT EXISTS (SELECT 1 FROM koktelo.posts p WHERE p.image_media_id = m.id)",
                new MapSqlParameterSource("id", id)) > 0;
    }

    public record Visible(String storageKey, String contentType) {
    }

    public record Orphan(Long id, String storageKey) {
    }
}
