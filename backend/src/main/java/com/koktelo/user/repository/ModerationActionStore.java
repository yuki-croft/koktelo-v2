package com.koktelo.user.repository;

import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 관리자 조치 내역(V8 moderation_actions). 현재 상태는 users에 있고, 여기는 누가 언제 왜 바꿨는지 남긴다. */
@Repository
public class ModerationActionStore {

    private final NamedParameterJdbcTemplate jdbc;

    public ModerationActionStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void add(Long targetUserId, Long actorId, String action, String reason, Instant suspendedUntil,
            Instant now) {
        jdbc.update("INSERT INTO koktelo.moderation_actions "
                        + "(target_user_id, actor_id, action, reason, suspended_until, created_at) "
                        + "VALUES (:target, :actor, :action, :reason, :until, :now)",
                new MapSqlParameterSource("target", targetUserId)
                        .addValue("actor", actorId)
                        .addValue("action", action)
                        .addValue("reason", reason)
                        .addValue("until", suspendedUntil == null ? null : Timestamp.from(suspendedUntil),
                                Types.TIMESTAMP)
                        .addValue("now", Timestamp.from(now)));
    }

    /** 최신순. 행마다 코드 · 사유 · 정지 종료 시각 · 시각을 돌려준다(표시 문구는 서비스가 만든다). */
    public List<Row> history(Long targetUserId) {
        return jdbc.query("SELECT id, action, reason, suspended_until, created_at FROM koktelo.moderation_actions "
                        + "WHERE target_user_id = :target ORDER BY created_at DESC, id DESC",
                new MapSqlParameterSource("target", targetUserId),
                (rs, rowNum) -> {
                    Timestamp until = rs.getTimestamp("suspended_until");
                    return new Row(rs.getLong("id"), rs.getString("action"), rs.getString("reason"),
                            until == null ? null : until.toInstant(), rs.getTimestamp("created_at").toInstant());
                });
    }

    public record Row(Long id, String action, String reason, Instant suspendedUntil, Instant createdAt) {
    }
}
