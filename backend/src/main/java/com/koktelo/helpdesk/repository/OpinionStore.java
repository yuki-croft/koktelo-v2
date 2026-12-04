package com.koktelo.helpdesk.repository;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 의견 그룹화 작업(1-Pager 013). 선점은 FOR UPDATE SKIP LOCKED + 임대로 해서 서버가 여러 대여도 같은 문의를
 * 함께 보내지 않는다(B1). 링크는 (문의, 그룹) PK라 같은 쌍은 한 번만 저장된다.
 */
@Repository
public class OpinionStore {

    private final NamedParameterJdbcTemplate jdbc;

    public OpinionStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 아직 어느 그룹에도 없고 시도가 남은 문의를 오래된 순으로 선점하고 시도 횟수를 올린다. */
    public List<PendingTicket> claim(Instant now, Duration lease, int maxAttempts, int limit) {
        return jdbc.query("UPDATE koktelo.support_tickets t "
                        + "SET classify_attempts = t.classify_attempts + 1, classify_updated_at = :now "
                        + "WHERE t.id IN (SELECT s.id FROM koktelo.support_tickets s "
                        + "WHERE s.classify_attempts < :maxAttempts "
                        + "AND (s.classify_updated_at IS NULL OR s.classify_updated_at < :leaseStart) "
                        + "AND NOT EXISTS (SELECT 1 FROM koktelo.ticket_opinion_links l WHERE l.ticket_id = s.id) "
                        + "ORDER BY s.created_at LIMIT :limit FOR UPDATE SKIP LOCKED) "
                        + "RETURNING t.id, t.title, t.body",
                new MapSqlParameterSource("now", Timestamp.from(now))
                        .addValue("leaseStart", Timestamp.from(now.minus(lease)))
                        .addValue("maxAttempts", maxAttempts)
                        .addValue("limit", limit),
                (rs, rowNum) -> new PendingTicket(rs.getLong("id"), rs.getString("title"), rs.getString("body")));
    }

    /** 프롬프트에 넣을 기존 그룹(전체 기간 건수 많은 순). */
    public List<GroupRef> groupsForPrompt(int limit) {
        return jdbc.query("SELECT g.id, g.title, g.summary FROM koktelo.opinion_groups g "
                        + "LEFT JOIN koktelo.ticket_opinion_links l ON l.group_id = g.id "
                        + "GROUP BY g.id ORDER BY count(l.ticket_id) DESC, g.id DESC LIMIT :limit",
                new MapSqlParameterSource("limit", limit),
                (rs, rowNum) -> new GroupRef(rs.getLong("id"), rs.getString("title"), rs.getString("summary")));
    }

    public Long createGroup(String title, String summary, Instant now) {
        return jdbc.queryForObject("INSERT INTO koktelo.opinion_groups (title, summary, created_at, updated_at) "
                        + "VALUES (:title, :summary, :now, :now) RETURNING id",
                new MapSqlParameterSource("title", title).addValue("summary", summary)
                        .addValue("now", Timestamp.from(now)),
                Long.class);
    }

    public void link(Long ticketId, Long groupId, Instant now) {
        jdbc.update("INSERT INTO koktelo.ticket_opinion_links (ticket_id, group_id, created_at) "
                        + "VALUES (:ticketId, :groupId, :now) ON CONFLICT DO NOTHING",
                new MapSqlParameterSource("ticketId", ticketId).addValue("groupId", groupId)
                        .addValue("now", Timestamp.from(now)));
    }

    public record PendingTicket(Long id, String title, String body) {
    }

    public record GroupRef(Long id, String title, String summary) {
    }
}
