package com.koktelo.helpdesk.repository;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 자동 답변 작업 상태(V7 support_tickets.ai_*). 선점은 DB 임대로 하므로 서버가 여러 대여도 한 곳만 호출한다
 * (1-Pager 009 B1). AI 댓글은 부분 유니크 인덱스로 문의당 한 건이다.
 */
@Repository
public class TicketAiStore {

    private static final String CLAIMABLE = "ai_reply_state = 'pending' AND ai_attempts < :maxAttempts "
            + "AND (ai_updated_at IS NULL OR ai_updated_at < :leaseStart)";

    private final NamedParameterJdbcTemplate jdbc;

    public TicketAiStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 선점에 성공하면 프롬프트 재료와 이번 시도 번호, 다른 곳이 처리 중이거나 끝났으면 비어 있다. */
    public Optional<Claim> claim(Long ticketId, Instant now, Duration lease, int maxAttempts) {
        List<Claim> claimed = jdbc.query("UPDATE koktelo.support_tickets "
                        + "SET ai_attempts = ai_attempts + 1, ai_updated_at = :now "
                        + "WHERE id = :id AND " + CLAIMABLE + " RETURNING id, author_id, title, body, ai_attempts",
                window(now, lease, maxAttempts).addValue("id", ticketId),
                (rs, rowNum) -> new Claim(rs.getLong("id"), rs.getLong("author_id"), rs.getString("title"),
                        rs.getString("body"), rs.getInt("ai_attempts")));
        return claimed.stream().findFirst();
    }

    /** 점검 작업이 다시 시도할 문의(오래된 순). */
    public List<Long> retryable(Instant now, Duration lease, int maxAttempts, int limit) {
        return jdbc.queryForList("SELECT id FROM koktelo.support_tickets WHERE " + CLAIMABLE
                        + " ORDER BY created_at LIMIT :limit",
                window(now, lease, maxAttempts).addValue("limit", limit), Long.class);
    }

    /** 시도를 다 쓰고 임대도 끝났는데 pending으로 남은 문의(마지막 시도 중 서버 중단)를 failed로 정리한다. */
    public int failExhausted(Instant now, Duration lease, int maxAttempts) {
        return jdbc.update("UPDATE koktelo.support_tickets SET ai_reply_state = 'failed', ai_updated_at = :now "
                        + "WHERE ai_reply_state = 'pending' AND ai_attempts >= :maxAttempts AND ai_updated_at < :leaseStart",
                window(now, lease, maxAttempts));
    }

    /** AI 댓글을 넣는다. 이미 있으면 false(다른 시도가 먼저 저장). */
    public boolean insertReply(Long ticketId, String body, Instant now) {
        return jdbc.update("INSERT INTO koktelo.ticket_comments (ticket_id, source, body, created_at) "
                        + "VALUES (:id, 'ai', :body, :now) ON CONFLICT (ticket_id) WHERE source = 'ai' DO NOTHING",
                new MapSqlParameterSource("id", ticketId).addValue("body", body).addValue("now", Timestamp.from(now)))
                == 1;
    }

    public void markState(Long ticketId, String aiState, Instant now) {
        jdbc.update("UPDATE koktelo.support_tickets SET ai_reply_state = :state, ai_updated_at = :now WHERE id = :id",
                new MapSqlParameterSource("id", ticketId).addValue("state", aiState)
                        .addValue("now", Timestamp.from(now)));
    }

    private static MapSqlParameterSource window(Instant now, Duration lease, int maxAttempts) {
        return new MapSqlParameterSource("now", Timestamp.from(now))
                .addValue("leaseStart", Timestamp.from(now.minus(lease)))
                .addValue("maxAttempts", maxAttempts);
    }

    /** 선점한 문의. attempt는 이번 시도 번호(1부터). */
    public record Claim(Long ticketId, Long authorId, String title, String body, int attempt) {
    }
}
