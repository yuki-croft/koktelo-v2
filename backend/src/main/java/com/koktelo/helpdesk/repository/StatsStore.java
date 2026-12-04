package com.koktelo.helpdesk.repository;

import com.koktelo.helpdesk.dto.SupportDtos.GroupStat;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 민원 통계 집계(계약 stats_rules, 1-Pager 013). 모든 쿼리가 같은 기간 조건 [start, end)을 쓰고(null이면 제한 없음),
 * 그룹 건수는 고유 문의 ID로 센다.
 */
@Repository
public class StatsStore {

    private static final String RANGE = "(CAST(:start AS TIMESTAMPTZ) IS NULL OR t.created_at >= :start) "
            + "AND (CAST(:end AS TIMESTAMPTZ) IS NULL OR t.created_at < :end)";
    static final int MAX_GROUPS = 100;

    private final NamedParameterJdbcTemplate jdbc;

    public StatsStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long totalTickets(Instant start, Instant end) {
        return count("SELECT count(*) FROM koktelo.support_tickets t WHERE " + RANGE, range(start, end));
    }

    public long unclassified(Instant start, Instant end) {
        return count("SELECT count(*) FROM koktelo.support_tickets t WHERE " + RANGE
                + " AND NOT EXISTS (SELECT 1 FROM koktelo.ticket_opinion_links l WHERE l.ticket_id = t.id)",
                range(start, end));
    }

    public List<GroupStat> groups(Instant start, Instant end) {
        return jdbc.query("SELECT g.id, g.title, g.summary, count(DISTINCT t.id) AS ticket_count "
                        + "FROM koktelo.opinion_groups g "
                        + "JOIN koktelo.ticket_opinion_links l ON l.group_id = g.id "
                        + "JOIN koktelo.support_tickets t ON t.id = l.ticket_id WHERE " + RANGE
                        + " GROUP BY g.id, g.title, g.summary ORDER BY ticket_count DESC, g.id DESC LIMIT :limit",
                range(start, end).addValue("limit", MAX_GROUPS),
                (rs, rowNum) -> new GroupStat(String.valueOf(rs.getLong("id")), rs.getString("title"),
                        rs.getString("summary"), rs.getLong("ticket_count")));
    }

    public boolean groupExists(Long groupId) {
        return count("SELECT count(*) FROM koktelo.opinion_groups WHERE id = :id",
                new MapSqlParameterSource("id", groupId)) > 0;
    }

    public List<TicketSummary> groupTickets(Long groupId, Instant start, Instant end, long offset, int limit) {
        return jdbc.query("SELECT " + TicketStore.SUMMARY_COLUMNS + " FROM koktelo.support_tickets t "
                        + "JOIN koktelo.ticket_opinion_links l ON l.ticket_id = t.id "
                        + "WHERE l.group_id = :groupId AND " + RANGE
                        + " ORDER BY t.created_at DESC, t.id DESC LIMIT :limit OFFSET :offset",
                range(start, end).addValue("groupId", groupId).addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> TicketStore.summary(rs));
    }

    public long groupTicketCount(Long groupId, Instant start, Instant end) {
        return count("SELECT count(*) FROM koktelo.support_tickets t "
                        + "JOIN koktelo.ticket_opinion_links l ON l.ticket_id = t.id "
                        + "WHERE l.group_id = :groupId AND " + RANGE,
                range(start, end).addValue("groupId", groupId));
    }

    private long count(String sql, MapSqlParameterSource params) {
        Long total = jdbc.queryForObject(sql, params, Long.class);
        return total == null ? 0 : total;
    }

    private static MapSqlParameterSource range(Instant start, Instant end) {
        return new MapSqlParameterSource()
                .addValue("start", start == null ? null : Timestamp.from(start), Types.TIMESTAMP)
                .addValue("end", end == null ? null : Timestamp.from(end), Types.TIMESTAMP);
    }
}
