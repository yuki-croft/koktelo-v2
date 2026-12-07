package com.koktelo.community.repository;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 글 상세의 사용자별 상태(좋아요 · 레시피 즐겨찾기)를 SQL로 읽는다.
 */
@Repository
public class PostViewerQuery {

    private final NamedParameterJdbcTemplate jdbc;

    public PostViewerQuery(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean likedBy(Long postId, Long userId) {
        return exists("SELECT EXISTS (SELECT 1 FROM koktelo.post_likes WHERE post_id = :postId AND user_id = :userId)",
                postId, userId);
    }

    public boolean recipeFavoritedBy(Long postId, Long userId) {
        return exists(
                "SELECT EXISTS (SELECT 1 FROM koktelo.favorite_recipes WHERE post_id = :postId AND user_id = :userId)",
                postId, userId);
    }

    private boolean exists(String sql, Long postId, Long userId) {
        Boolean found = jdbc.queryForObject(sql,
                new MapSqlParameterSource("postId", postId).addValue("userId", userId), Boolean.class);
        return Boolean.TRUE.equals(found);
    }
}
