package com.koktelo.community.repository;

import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 글 상세의 사용자별 상태(좋아요 · 레시피 즐겨찾기)와 이미지 소유 확인.
 * 해당 엔티티(좋아요 · 미디어)는 2 · 3단계에서 만든다. 지금은 존재 여부만 SQL로 읽는다.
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

    /** 이미지가 그 사용자가 올린 것인지(다른 사람의 업로드를 글에 붙이지 못하게). */
    public boolean mediaOwnedBy(Long mediaId, Long userId) {
        List<Long> owners = jdbc.queryForList("SELECT uploader_id FROM koktelo.media WHERE id = :mediaId",
                new MapSqlParameterSource("mediaId", mediaId), Long.class);
        return owners.size() == 1 && owners.get(0).equals(userId);
    }

    private boolean exists(String sql, Long postId, Long userId) {
        Boolean found = jdbc.queryForObject(sql,
                new MapSqlParameterSource("postId", postId).addValue("userId", userId), Boolean.class);
        return Boolean.TRUE.equals(found);
    }
}
