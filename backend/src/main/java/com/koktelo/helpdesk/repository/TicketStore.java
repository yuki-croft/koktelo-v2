package com.koktelo.helpdesk.repository;

import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.helpdesk.dto.SupportDtos.TicketComment;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 문의 저장 · 조회(V7 support_tickets · ticket_comments). 작성자 확인은 조회 조건에 넣는다(1-Pager 009 §1). */
@Repository
public class TicketStore {

    static final String SUMMARY_COLUMNS = "t.id, t.title, t.state, t.ai_reply_state, t.created_at";

    private final NamedParameterJdbcTemplate jdbc;

    public TicketStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Long create(Long authorId, String title, String body) {
        return jdbc.queryForObject("INSERT INTO koktelo.support_tickets (author_id, title, body) "
                        + "VALUES (:authorId, :title, :body) RETURNING id",
                new MapSqlParameterSource("authorId", authorId).addValue("title", title).addValue("body", body),
                Long.class);
    }

    /** AI 상담에서 운영팀으로 넘긴 문의. 이미 AI와 상담했으므로 자동 답변을 돌리지 않는다(1-Pager 014 §3). */
    public Long createEscalated(Long authorId, String title, String body, java.time.Instant now) {
        return jdbc.queryForObject("INSERT INTO koktelo.support_tickets "
                        + "(author_id, title, body, ai_reply_state, ai_updated_at, created_at, updated_at) "
                        + "VALUES (:authorId, :title, :body, 'complete', :now, :now, :now) RETURNING id",
                new MapSqlParameterSource("authorId", authorId).addValue("title", title).addValue("body", body)
                        .addValue("now", java.sql.Timestamp.from(now)),
                Long.class);
    }

    public List<TicketSummary> pageByAuthor(Long authorId, long offset, int limit) {
        return jdbc.query("SELECT " + SUMMARY_COLUMNS + " FROM koktelo.support_tickets t "
                        + "WHERE t.author_id = :authorId ORDER BY t.created_at DESC, t.id DESC "
                        + "LIMIT :limit OFFSET :offset",
                new MapSqlParameterSource("authorId", authorId).addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> summary(rs));
    }

    public long countByAuthor(Long authorId) {
        Long total = jdbc.queryForObject("SELECT count(*) FROM koktelo.support_tickets WHERE author_id = :authorId",
                new MapSqlParameterSource("authorId", authorId), Long.class);
        return total == null ? 0 : total;
    }

    /** 작성자 본인의 문의만 찾는다. 남의 문의는 없는 것과 같다. */
    public Optional<TicketDetail> findOwned(Long ticketId, Long authorId) {
        return find("t.id = :id AND t.author_id = :authorId",
                new MapSqlParameterSource("id", ticketId).addValue("authorId", authorId), ticketId);
    }

    /** 운영팀용: 작성자와 관계없이 찾는다(경로 권한은 SecurityConfig가 본다). */
    public Optional<TicketDetail> findAny(Long ticketId) {
        return find("t.id = :id", new MapSqlParameterSource("id", ticketId), ticketId);
    }

    private Optional<TicketDetail> find(String condition, MapSqlParameterSource params, Long ticketId) {
        List<TicketDetail> found = jdbc.query("SELECT " + SUMMARY_COLUMNS + ", t.body, u.id AS author_id, u.nickname "
                        + "FROM koktelo.support_tickets t JOIN koktelo.users u ON u.id = t.author_id WHERE " + condition,
                params, (rs, rowNum) -> detail(rs, List.of()));
        return found.stream().findFirst().map(t -> withComments(t, comments(ticketId)));
    }

    /** 답변은 오래된 순(대화 순서). */
    public List<TicketComment> comments(Long ticketId) {
        return jdbc.query("SELECT id, source, body, created_at FROM koktelo.ticket_comments "
                        + "WHERE ticket_id = :id ORDER BY created_at, id",
                new MapSqlParameterSource("id", ticketId),
                (rs, rowNum) -> new TicketComment(String.valueOf(rs.getLong("id")), rs.getString("source"),
                        rs.getString("body"), instant(rs, "created_at")));
    }

    static TicketSummary summary(ResultSet rs) throws SQLException {
        return new TicketSummary(String.valueOf(rs.getLong("id")), rs.getString("title"), rs.getString("state"),
                rs.getString("ai_reply_state"), instant(rs, "created_at"));
    }

    private static TicketDetail detail(ResultSet rs, List<TicketComment> comments) throws SQLException {
        TicketSummary s = summary(rs);
        Author author = new Author(String.valueOf(rs.getLong("author_id")), rs.getString("nickname"));
        return new TicketDetail(s.id(), s.title(), s.state(), s.aiReplyState(), s.createdAt(), rs.getString("body"),
                author, comments);
    }

    private static TicketDetail withComments(TicketDetail t, List<TicketComment> comments) {
        return new TicketDetail(t.id(), t.title(), t.state(), t.aiReplyState(), t.createdAt(), t.body(), t.author(),
                comments);
    }

    static String instant(ResultSet rs, String column) throws SQLException {
        return rs.getTimestamp(column).toInstant().toString();
    }
}
