package com.koktelo.community.repository;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 글 숨김(1-Pager 028). 엔티티 저장이 덮어쓰지 못하도록 SQL로만 바꾼다. */
@Repository
public class PostModerationStore {

    private final NamedParameterJdbcTemplate jdbc;

    public PostModerationStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 신고 처리 전에 글 행을 잠근다. 신고 처리의 잠금 순서는 항상 글 → 신고다. */
    public boolean lock(Long postId) {
        return !jdbc.queryForList("SELECT id FROM koktelo.posts WHERE id = :id FOR NO KEY UPDATE",
                new MapSqlParameterSource("id", postId), Long.class).isEmpty();
    }

    /** 삭제되지 않은 글이면 숨김 값을 바꾼다. */
    public boolean setHidden(Long postId, boolean hidden) {
        return jdbc.update("UPDATE koktelo.posts SET hidden = :hidden WHERE id = :id AND deleted_at IS NULL",
                new MapSqlParameterSource("id", postId).addValue("hidden", hidden)) > 0;
    }
}
