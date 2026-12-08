package com.koktelo.helpdesk.repository;

import com.koktelo.helpdesk.dto.ChatDtos.ChatMessage;
import com.koktelo.helpdesk.dto.ChatDtos.ChatSummary;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** AI 채팅 상담 저장(V10, 1-Pager 014). 작성자 확인은 조회 조건에 넣고, 질문 · 답은 한 번에 저장한다(B1). */
@Repository
public class ChatStore {

    static final int PREVIEW_CODE_POINTS = 80;

    private final NamedParameterJdbcTemplate jdbc;

    public ChatStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Long create(Long userId, Instant now) {
        return jdbc.queryForObject("INSERT INTO koktelo.support_chats (user_id, created_at, updated_at) "
                        + "VALUES (:userId, :now, :now) RETURNING id",
                new MapSqlParameterSource("userId", userId).addValue("now", Timestamp.from(now)), Long.class);
    }

    /** 메시지가 있는 상담만, 최근 대화순. 마지막 메시지 앞부분을 함께 준다. */
    public List<ChatSummary> pageByUser(Long userId, long offset, int limit) {
        return jdbc.query("SELECT c.id, c.title, c.ticket_id, c.updated_at, "
                        + "(SELECT m.content FROM koktelo.support_chat_messages m WHERE m.chat_id = c.id "
                        + "ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message "
                        + "FROM koktelo.support_chats c WHERE c.user_id = :userId AND c.message_count > 0 "
                        + "ORDER BY c.updated_at DESC, c.id DESC LIMIT :limit OFFSET :offset",
                new MapSqlParameterSource("userId", userId).addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> new ChatSummary(String.valueOf(rs.getLong("id")), rs.getString("title"),
                        ticketId(rs), preview(rs.getString("last_message")), instant(rs, "updated_at")));
    }

    public long countByUser(Long userId) {
        Long total = jdbc.queryForObject("SELECT count(*) FROM koktelo.support_chats "
                        + "WHERE user_id = :userId AND message_count > 0",
                new MapSqlParameterSource("userId", userId), Long.class);
        return total == null ? 0 : total;
    }

    /** 작성자의 상담만 찾는다. forUpdate면 행을 잠근다(넘기기 · 저장이 겹치지 않게). */
    public Optional<ChatRow> findOwned(Long chatId, Long userId, boolean forUpdate) {
        return jdbc.query("SELECT id, title, ticket_id, message_count FROM koktelo.support_chats "
                        + "WHERE id = :id AND user_id = :userId" + (forUpdate ? " FOR UPDATE" : ""),
                new MapSqlParameterSource("id", chatId).addValue("userId", userId),
                (rs, rowNum) -> new ChatRow(rs.getLong("id"), rs.getString("title"), ticketIdValue(rs),
                        rs.getInt("message_count"))).stream().findFirst();
    }

    /** 오래된 순. limit이 있으면 최근 limit개를 오래된 순으로 준다. */
    public List<ChatMessage> messages(Long chatId, int limit) {
        return jdbc.query("SELECT * FROM (SELECT id, role, content, created_at FROM koktelo.support_chat_messages "
                        + "WHERE chat_id = :id ORDER BY created_at DESC, id DESC LIMIT :limit) recent "
                        + "ORDER BY created_at, id",
                new MapSqlParameterSource("id", chatId).addValue("limit", limit),
                (rs, rowNum) -> new ChatMessage(String.valueOf(rs.getLong("id")), rs.getString("role"),
                        rs.getString("content"), instant(rs, "created_at")));
    }

    public Long addMessage(Long chatId, String role, String content, Instant at) {
        return addMessage(chatId, role, content, at, null);
    }

    public Long addMessage(Long chatId, String role, String content, Instant at, UUID requestId) {
        return jdbc.queryForObject("""
                INSERT INTO koktelo.support_chat_messages (chat_id, role, content, created_at, request_id)
                VALUES (:id, :role, :content, :at, :requestId) RETURNING id
                """,
                new MapSqlParameterSource("id", chatId).addValue("role", role).addValue("content", content)
                        .addValue("at", Timestamp.from(at)).addValue("requestId", requestId, Types.OTHER),
                Long.class);
    }

    public Optional<SavedTurnRow> findTurn(Long chatId, UUID requestId) {
        return jdbc.query("""
                SELECT q.id AS question_id,
                    (SELECT a.id FROM koktelo.support_chat_messages a
                     WHERE a.chat_id = q.chat_id AND a.role = 'assistant' AND a.id > q.id ORDER BY a.id LIMIT 1) AS answer_id
                FROM koktelo.support_chat_messages q WHERE q.chat_id = :chatId AND q.request_id = :requestId
                """, new MapSqlParameterSource("chatId", chatId).addValue("requestId", requestId, Types.OTHER),
                (rs, rowNum) -> new SavedTurnRow(rs.getLong("question_id"), rs.getLong("answer_id")))
                .stream().findFirst();
    }

    /** 질문 · 답 2개를 더한다. 첫 질문이면 제목도 바꾼다. */
    public void touch(Long chatId, String titleIfFirst, Instant now) {
        jdbc.update("UPDATE koktelo.support_chats SET message_count = message_count + 2, updated_at = :now, "
                        + "title = CASE WHEN message_count = 0 THEN :title ELSE title END WHERE id = :id",
                new MapSqlParameterSource("id", chatId).addValue("title", titleIfFirst)
                        .addValue("now", Timestamp.from(now)));
    }

    public void linkTicket(Long chatId, Long ticketId, Instant now) {
        jdbc.update("UPDATE koktelo.support_chats SET ticket_id = :ticketId, updated_at = :now WHERE id = :id",
                new MapSqlParameterSource("id", chatId).addValue("ticketId", ticketId)
                        .addValue("now", Timestamp.from(now)));
    }

    static String preview(String content) {
        if (content == null || content.codePointCount(0, content.length()) <= PREVIEW_CODE_POINTS) {
            return content;
        }
        return content.substring(0, content.offsetByCodePoints(0, PREVIEW_CODE_POINTS)) + "…";
    }

    private static String ticketId(ResultSet rs) throws SQLException {
        Long id = ticketIdValue(rs);
        return id == null ? null : String.valueOf(id);
    }

    private static Long ticketIdValue(ResultSet rs) throws SQLException {
        long id = rs.getLong("ticket_id");
        return rs.wasNull() ? null : id;
    }

    private static String instant(ResultSet rs, String column) throws SQLException {
        return rs.getTimestamp(column).toInstant().toString();
    }

    public record ChatRow(Long id, String title, Long ticketId, int messageCount) {

        public boolean escalated() {
            return ticketId != null;
        }
    }

    public record SavedTurnRow(long questionId, long answerId) {
    }
}
