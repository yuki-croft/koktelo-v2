package com.koktelo.community.repository;

import com.koktelo.community.dto.ModerationDtos.AdminReport;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 신고 저장 · 관리자 조회 · 상태 변경(V5 reports). 같은 사람의 같은 글은 DB 유니크 제약으로 한 건만 남는다
 * (1-Pager 008 A1). state가 null이면 모든 상태를 읽는다.
 */
@Repository
public class ReportStore {

    private final NamedParameterJdbcTemplate jdbc;

    public ReportStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 새로 접수했으면 신고 ID, 이미 신고한 글이면 비어 있다. */
    public Optional<Long> add(Long postId, Long reporterId, String reason, String snapshotJson, Long snapshotMediaId) {
        List<Long> ids = jdbc.queryForList("""
                        INSERT INTO koktelo.reports (post_id, reporter_id, reason, post_snapshot, snapshot_media_id)
                        VALUES (:postId, :reporterId, :reason, CAST(:snapshot AS jsonb), :mediaId)
                        ON CONFLICT ON CONSTRAINT uk_reports_post_reporter DO NOTHING RETURNING id
                        """,
                new MapSqlParameterSource("postId", postId)
                        .addValue("reporterId", reporterId)
                        .addValue("reason", reason)
                        .addValue("snapshot", snapshotJson)
                        .addValue("mediaId", snapshotMediaId, Types.BIGINT),
                Long.class);
        return ids.stream().findFirst();
    }

    public List<AdminReport> page(String state, long offset, int limit) {
        return jdbc.query("SELECT r.id, r.post_id, p.title, r.reason, r.created_at, r.state "
                        + "FROM koktelo.reports r JOIN koktelo.posts p ON p.id = r.post_id "
                        + "WHERE (CAST(:state AS VARCHAR) IS NULL OR r.state = :state) "
                        + "ORDER BY r.created_at DESC, r.id DESC LIMIT :limit OFFSET :offset",
                new MapSqlParameterSource().addValue("state", state, Types.VARCHAR)
                        .addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> new AdminReport(String.valueOf(rs.getLong("id")), String.valueOf(rs.getLong("post_id")),
                        rs.getString("title"), rs.getString("reason"),
                        rs.getTimestamp("created_at").toInstant().toString(), rs.getString("state")));
    }

    public long count(String state) {
        Long total = jdbc.queryForObject("SELECT count(*) FROM koktelo.reports "
                        + "WHERE (CAST(:state AS VARCHAR) IS NULL OR state = :state)",
                new MapSqlParameterSource().addValue("state", state, Types.VARCHAR), Long.class);
        return total == null ? 0 : total;
    }

    public Optional<Long> postIdOf(Long reportId) {
        return jdbc.queryForList("SELECT post_id FROM koktelo.reports WHERE id = :id",
                new MapSqlParameterSource("id", reportId), Long.class).stream().findFirst();
    }

    /** open일 때만 결정한다. 이미 처리됐거나 없으면 false. */
    public boolean decide(Long reportId, String state, Long handlerId, Instant now) {
        return jdbc.update("""
                UPDATE koktelo.reports SET state = :state, handled_by = :handler, handled_at = :now
                WHERE id = :id AND state = 'open'
                """, new MapSqlParameterSource("id", reportId).addValue("state", state)
                        .addValue("handler", handlerId).addValue("now", Timestamp.from(now))) > 0;
    }

    public Optional<String> stateOf(Long reportId) {
        return jdbc.queryForList("SELECT state FROM koktelo.reports WHERE id = :id",
                new MapSqlParameterSource("id", reportId), String.class).stream().findFirst();
    }

    /** 같은 글의 남은 open 신고를 함께 닫는다. */
    public int closeOpenFor(Long postId, Long handlerId, Instant now) {
        return jdbc.update("""
                UPDATE koktelo.reports SET state = 'actioned', handled_by = :handler, handled_at = :now
                WHERE post_id = :postId AND state = 'open'
                """, new MapSqlParameterSource("postId", postId)
                        .addValue("handler", handlerId).addValue("now", Timestamp.from(now)));
    }

    public Optional<ReportDetailRow> detail(Long reportId) {
        return jdbc.query("""
                SELECT r.id, r.post_id, r.reason, r.state, r.created_at, r.handled_at,
                       r.post_snapshot::text AS snapshot, r.snapshot_purged_at,
                       p.title AS current_title, p.hidden, p.deleted_at
                FROM koktelo.reports r JOIN koktelo.posts p ON p.id = r.post_id WHERE r.id = :id
                """, new MapSqlParameterSource("id", reportId),
                (rs, rowNum) -> new ReportDetailRow(rs.getLong("id"), rs.getLong("post_id"), rs.getString("reason"),
                        rs.getString("state"), instant(rs.getTimestamp("created_at")),
                        instant(rs.getTimestamp("handled_at")), rs.getString("snapshot"),
                        instant(rs.getTimestamp("snapshot_purged_at")), rs.getString("current_title"),
                        rs.getBoolean("hidden"), instant(rs.getTimestamp("deleted_at"))))
                .stream().findFirst();
    }

    /** 처리 후 보관 기간이 지난 스냅샷을 비운다. */
    public int purgeSnapshots(Instant handledBefore, Instant now) {
        return jdbc.update("""
                UPDATE koktelo.reports SET post_snapshot = NULL, snapshot_media_id = NULL, snapshot_purged_at = :now
                WHERE state <> 'open' AND handled_at < :before AND snapshot_purged_at IS NULL
                  AND (post_snapshot IS NOT NULL OR snapshot_media_id IS NOT NULL)
                """, new MapSqlParameterSource("before", Timestamp.from(handledBefore))
                        .addValue("now", Timestamp.from(now)));
    }

    private static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }

    public record ReportDetailRow(long id, long postId, String reason, String state, Instant createdAt, Instant handledAt,
            String snapshot, Instant snapshotPurgedAt, String currentTitle, boolean hidden, Instant deletedAt) {
    }
}
