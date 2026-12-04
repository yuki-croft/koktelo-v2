package com.koktelo.notification.repository;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 알림 쌓기(V7 notifications). 조회 · 읽음 API는 알림 기능에서 만든다(1-Pager 006 §1).
 * 호출한 쪽 트랜잭션에서 실행되므로 원인(댓글 등)과 함께 저장되거나 함께 취소된다.
 */
@Repository
public class NotificationStore {

    private final NamedParameterJdbcTemplate jdbc;

    public NotificationStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void add(Long userId, String type, String title, String description, String targetPath) {
        jdbc.update("INSERT INTO koktelo.notifications (user_id, type, title, description, target_path) "
                        + "VALUES (:userId, :type, :title, :description, :targetPath)",
                new MapSqlParameterSource("userId", userId)
                        .addValue("type", type)
                        .addValue("title", title)
                        .addValue("description", description)
                        .addValue("targetPath", targetPath));
    }
}
