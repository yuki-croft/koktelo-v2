package com.koktelo.community.repository;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 좋아요 · 개수의 원자적 갱신(1-Pager 006 A1). 행이 실제로 들어가거나 지워졌을 때만 개수를 바꾼다.
 * Post 엔티티의 개수 칼럼은 updatable=false라서 엔티티 저장이 이 값을 덮어쓰지 않는다.
 */
@Repository
public class ReactionStore {

    private final NamedParameterJdbcTemplate jdbc;

    public ReactionStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void like(Long postId, Long userId) {
        int inserted = jdbc.update("INSERT INTO koktelo.post_likes (user_id, post_id) VALUES (:userId, :postId) "
                + "ON CONFLICT DO NOTHING", params(postId, userId));
        if (inserted == 1) {
            jdbc.update("UPDATE koktelo.posts SET like_count = like_count + 1 WHERE id = :postId",
                    params(postId, userId));
        }
    }

    public void unlike(Long postId, Long userId) {
        int deleted = jdbc.update("DELETE FROM koktelo.post_likes WHERE user_id = :userId AND post_id = :postId",
                params(postId, userId));
        if (deleted == 1) {
            jdbc.update("UPDATE koktelo.posts SET like_count = like_count - 1 WHERE id = :postId AND like_count > 0",
                    params(postId, userId));
        }
    }

    public void incrementComments(Long postId) {
        jdbc.update("UPDATE koktelo.posts SET comment_count = comment_count + 1 WHERE id = :postId",
                new MapSqlParameterSource("postId", postId));
    }

    private static MapSqlParameterSource params(Long postId, Long userId) {
        return new MapSqlParameterSource("postId", postId).addValue("userId", userId);
    }
}
