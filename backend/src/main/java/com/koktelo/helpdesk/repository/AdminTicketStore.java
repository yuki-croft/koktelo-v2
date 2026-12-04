package com.koktelo.helpdesk.repository;

import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 운영팀 문의 목록 · 운영팀 답변 · 처리 상태(1-Pager 012). 기간은 [start, end) 반열린 구간이고,
 * state · start · end가 null이면 그 조건을 쓰지 않는다.
 */
@Repository
public class AdminTicketStore {

    private static final String FILTER = "(CAST(:state AS VARCHAR) IS NULL OR t.state = :state) "
            + "AND (CAST(:start AS TIMESTAMPTZ) IS NULL OR t.created_at >= :start) "
            + "AND (CAST(:end AS TIMESTAMPTZ) IS NULL OR t.created_at < :end)";

    private final NamedParameterJdbcTemplate jdbc;

    public AdminTicketStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<TicketSummary> page(String state, Instant start, Instant end, long offset, int limit) {
        return jdbc.query("SELECT " + TicketStore.SUMMARY_COLUMNS + " FROM koktelo.support_tickets t WHERE " + FILTER
                        + " ORDER BY t.created_at DESC, t.id DESC LIMIT :limit OFFSET :offset",
                filter(state, start, end).addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> TicketStore.summary(rs));
    }

    public long count(String state, Instant start, Instant end) {
        Long total = jdbc.queryForObject("SELECT count(*) FROM koktelo.support_tickets t WHERE " + FILTER,
                filter(state, start, end), Long.class);
        return total == null ? 0 : total;
    }

    public Long addStaffComment(Long ticketId, Long staffId, String body, Instant now) {
        return jdbc.queryForObject("INSERT INTO koktelo.ticket_comments (ticket_id, source, staff_id, body, created_at) "
                        + "VALUES (:id, 'staff', :staff, :body, :now) RETURNING id",
                new MapSqlParameterSource("id", ticketId).addValue("staff", staffId).addValue("body", body)
                        .addValue("now", Timestamp.from(now)),
                Long.class);
    }

    /** 바뀐 행 수(없는 문의면 0). */
    public int changeState(Long ticketId, String state, Instant now) {
        return jdbc.update("UPDATE koktelo.support_tickets SET state = :state, updated_at = :now WHERE id = :id",
                new MapSqlParameterSource("id", ticketId).addValue("state", state).addValue("now", Timestamp.from(now)));
    }

    private static MapSqlParameterSource filter(String state, Instant start, Instant end) {
        return new MapSqlParameterSource()
                .addValue("state", state, Types.VARCHAR)
                .addValue("start", start == null ? null : Timestamp.from(start), Types.TIMESTAMP)
                .addValue("end", end == null ? null : Timestamp.from(end), Types.TIMESTAMP);
    }
}
