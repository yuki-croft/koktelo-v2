package com.koktelo.notification.repository;

import com.koktelo.notification.dto.NotificationResponse;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 알림 쌓기 · 조회 · 읽음(V7 notifications, 1-Pager 007 A1).
 * add는 호출한 쪽 트랜잭션에서 실행되므로 원인(댓글 등)과 함께 저장되거나 함께 취소된다.
 */
@Repository
public class NotificationStore {

    private static final String LIST_SQL = """
            SELECT id, title, description, target_path, created_at, read_at IS NOT NULL AS is_read
            FROM koktelo.notifications
            WHERE user_id = :userId
            ORDER BY created_at DESC, id DESC
            LIMIT :limit OFFSET :offset""";

    private final NamedParameterJdbcTemplate jdbc;

    public NotificationStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void add(Long userId, String type, String title, String description, String targetPath) {
        jdbc.update("INSERT INTO koktelo.notifications (user_id, type, title, description, target_path) "
                        + "VALUES (:userId, :type, :title, :description, :targetPath)",
                params(userId)
                        .addValue("type", type)
                        .addValue("title", title)
                        .addValue("description", description)
                        .addValue("targetPath", targetPath));
    }

    public List<NotificationResponse> page(Long userId, long offset, int limit) {
        return jdbc.query(LIST_SQL, params(userId).addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> toResponse(rs));
    }

    public long count(Long userId) {
        Long total = jdbc.queryForObject(
                "SELECT count(*) FROM koktelo.notifications WHERE user_id = :userId", params(userId), Long.class);
        return total == null ? 0 : total;
    }

    /** 본인 알림이면 읽음 처리하고 1, 없거나 남의 알림이면 0. 처음 읽은 시각은 유지한다. */
    public int markRead(Long userId, Long notificationId, Instant now) {
        return jdbc.update("UPDATE koktelo.notifications SET read_at = COALESCE(read_at, :now) "
                        + "WHERE id = :id AND user_id = :userId",
                params(userId).addValue("id", notificationId).addValue("now", Timestamp.from(now)));
    }

    private static NotificationResponse toResponse(ResultSet rs) throws SQLException {
        return new NotificationResponse(
                String.valueOf(rs.getLong("id")),
                rs.getString("title"),
                rs.getString("description"),
                rs.getString("target_path"),
                rs.getTimestamp("created_at").toInstant().toString(),
                rs.getBoolean("is_read"));
    }

    private static MapSqlParameterSource params(Long userId) {
        return new MapSqlParameterSource("userId", userId);
    }
}
