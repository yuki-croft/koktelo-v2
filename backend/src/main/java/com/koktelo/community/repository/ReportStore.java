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
    public Optional<Long> add(Long postId, Long reporterId, String reason) {
        List<Long> ids = jdbc.queryForList("INSERT INTO koktelo.reports (post_id, reporter_id, reason) "
                        + "VALUES (:postId, :reporterId, :reason) "
                        + "ON CONFLICT ON CONSTRAINT uk_reports_post_reporter DO NOTHING RETURNING id",
                new MapSqlParameterSource("postId", postId)
                        .addValue("reporterId", reporterId)
                        .addValue("reason", reason),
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

    /** 상태를 바꾸고 대상 글 ID를 돌려준다. open으로 되돌리면 처리자 · 처리 시각을 비운다. 없는 신고면 비어 있다. */
    public Optional<Long> changeState(Long reportId, String state, Long handlerId, Instant now) {
        boolean reopen = "open".equals(state);
        List<Long> postIds = jdbc.queryForList("UPDATE koktelo.reports SET state = :state, "
                        + "handled_by = :handler, handled_at = :handledAt WHERE id = :id RETURNING post_id",
                new MapSqlParameterSource("id", reportId)
                        .addValue("state", state)
                        .addValue("handler", reopen ? null : handlerId, Types.BIGINT)
                        .addValue("handledAt", reopen ? null : Timestamp.from(now), Types.TIMESTAMP),
                Long.class);
        return postIds.stream().findFirst();
    }
}
