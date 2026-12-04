package com.koktelo.media.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 업로드 이미지 기록(V5 media). 공개 여부는 연결된 글(숨김 · 삭제 아님)로 판단한다(1-Pager 015 B1). */
@Repository
public class MediaStore {

    private final NamedParameterJdbcTemplate jdbc;

    public MediaStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Long insert(Long uploaderId, String storageKey, String contentType, int size, Instant now) {
        return jdbc.queryForObject("INSERT INTO koktelo.media (uploader_id, storage_key, content_type, size_bytes, "
                        + "created_at) VALUES (:uploader, :key, :type, :size, :now) RETURNING id",
                new MapSqlParameterSource("uploader", uploaderId).addValue("key", storageKey)
                        .addValue("type", contentType).addValue("size", size).addValue("now", Timestamp.from(now)),
                Long.class);
    }

    public int countSince(Long uploaderId, Instant since) {
        Integer count = jdbc.queryForObject("SELECT count(*) FROM koktelo.media "
                        + "WHERE uploader_id = :uploader AND created_at >= :since",
                new MapSqlParameterSource("uploader", uploaderId).addValue("since", Timestamp.from(since)),
                Integer.class);
        return count == null ? 0 : count;
    }

    /** 공개 글이 쓰는 이미지면 저장소 키와 형식을 돌려준다. 아니면 비어 있다(404). */
    public Optional<Stored> findPublic(Long mediaId) {
        return jdbc.query("SELECT m.storage_key, m.content_type FROM koktelo.media m WHERE m.id = :id "
                        + "AND EXISTS (SELECT 1 FROM koktelo.posts p WHERE p.image_media_id = m.id "
                        + "AND p.hidden = FALSE AND p.deleted_at IS NULL)",
                new MapSqlParameterSource("id", mediaId),
                (rs, rowNum) -> new Stored(mediaId, rs.getString("storage_key"), rs.getString("content_type")))
                .stream().findFirst();
    }

    /** 정리 대상: before보다 오래됐고 삭제되지 않은 글 어디에도 연결되지 않은 이미지. */
    public List<Stored> orphans(Instant before, int limit) {
        return jdbc.query("SELECT m.id, m.storage_key, m.content_type FROM koktelo.media m "
                        + "WHERE m.created_at < :before AND NOT EXISTS (SELECT 1 FROM koktelo.posts p "
                        + "WHERE p.image_media_id = m.id AND p.deleted_at IS NULL) ORDER BY m.id LIMIT :limit",
                new MapSqlParameterSource("before", Timestamp.from(before)).addValue("limit", limit),
                (rs, rowNum) -> new Stored(rs.getLong("id"), rs.getString("storage_key"), rs.getString("content_type")));
    }

    /** 행을 지운다. 삭제된 글이 가리키던 경우 FK(ON DELETE SET NULL)로 연결이 비워진다. */
    public void delete(Long mediaId) {
        jdbc.update("DELETE FROM koktelo.media WHERE id = :id", new MapSqlParameterSource("id", mediaId));
    }

    public record Stored(Long id, String storageKey, String contentType) {
    }
}
