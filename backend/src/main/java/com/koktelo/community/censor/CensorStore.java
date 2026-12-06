package com.koktelo.community.censor;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * 2차 AI 점검의 읽기 · 쓰기(1-Pager 022 §3, V16). 글을 읽을 때의 updated_at이 그대로일 때만 쓴다 —
 * 점검 중에 작성자가 고친 글 · 댓글은 덮지 않고 다음 회차에 다시 본다. 가려도 updated_at은 바꾸지 않는다.
 */
@Repository
public class CensorStore {

    static final String JOB = "board_review";
    private static final String NEEDS_REVIEW = "(c.ai_reviewed_at IS NULL OR c.updated_at > c.ai_reviewed_at)";

    private final NamedParameterJdbcTemplate jdbc;

    public CensorStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 이번 회차 실행권. 다른 서버가 돌고 있으면(stale 전) false. */
    public boolean claimRun(Instant now, Duration stale) {
        return !jdbc.queryForList("""
                        INSERT INTO koktelo.job_runs (name, started_at) VALUES (:job, :now)
                        ON CONFLICT (name) DO UPDATE SET started_at = :now, finished_at = NULL
                        WHERE koktelo.job_runs.finished_at IS NOT NULL OR koktelo.job_runs.started_at < :stale
                        RETURNING name
                        """, times(now).addValue("stale", Timestamp.from(now.minus(stale))), String.class).isEmpty();
    }

    public void finishRun(Instant now) {
        jdbc.update("UPDATE koktelo.job_runs SET finished_at = :now WHERE name = :job", times(now));
    }

    /** 점검할 글: 글이 새로 쓰였거나 고쳐졌거나, 새 · 고친 댓글이 있는 글. 실패했던 글은 뒤로. */
    public List<Long> postsToReview(int limit) {
        return jdbc.queryForList("SELECT p.id FROM koktelo.posts p WHERE p.deleted_at IS NULL AND ("
                        + "p.ai_reviewed_at IS NULL OR p.updated_at > p.ai_reviewed_at OR EXISTS ("
                        + "SELECT 1 FROM koktelo.comments c WHERE c.post_id = p.id AND c.deleted_at IS NULL AND "
                        + NEEDS_REVIEW + ")) ORDER BY p.ai_review_tried_at NULLS FIRST, p.id LIMIT :limit",
                new MapSqlParameterSource("limit", limit), Long.class);
    }

    /** 글(레시피 포함)과 점검할 댓글을 읽는다. 글이 지워졌으면 비어 있다. */
    public Optional<Snapshot> snapshot(Long postId) {
        MapSqlParameterSource id = new MapSqlParameterSource("id", postId);
        Optional<Snapshot> post = jdbc.query("SELECT p.title, p.body, p.updated_at, r.name, r.instructions "
                        + "FROM koktelo.posts p LEFT JOIN koktelo.post_recipes r ON r.post_id = p.id "
                        + "WHERE p.id = :id AND p.deleted_at IS NULL", id,
                (rs, rowNum) -> new Snapshot(postId, rs.getTimestamp("updated_at").toInstant(),
                        new Texts(rs.getString("title"), rs.getString("body"), rs.getString("name"),
                                rs.getString("instructions")), List.of()))
                .stream().findFirst();
        return post.map(found -> found.withComments(jdbc.query("SELECT c.id, c.body, c.updated_at "
                        + "FROM koktelo.comments c WHERE c.post_id = :id AND c.deleted_at IS NULL AND " + NEEDS_REVIEW
                        + " ORDER BY c.id",
                id, (rs, rowNum) -> new CommentText(rs.getLong("id"), rs.getString("body"),
                        rs.getTimestamp("updated_at").toInstant()))));
    }

    /** 글 결과를 쓴다(가린 글이면 글 · 레시피 · 도감 이름도). 그사이 고쳐졌으면 false. */
    @Transactional
    public boolean applyPost(Snapshot read, Texts masked, Instant now) {
        MapSqlParameterSource params = times(now).addValue("id", read.postId())
                .addValue("read", Timestamp.from(read.updatedAt())).addValue("title", masked.title())
                .addValue("body", masked.body()).addValue("name", masked.recipeName())
                .addValue("instructions", masked.instructions());
        int updated = jdbc.update("UPDATE koktelo.posts SET title = :title, body = :body, ai_reviewed_at = :now, "
                + "ai_review_tried_at = :now WHERE id = :id AND updated_at = :read AND deleted_at IS NULL", params);
        if (updated == 0) {
            return false;
        }
        if (masked.recipeName() != null && !masked.equals(read.texts())) {
            jdbc.update("UPDATE koktelo.post_recipes SET name = :name, instructions = :instructions "
                    + "WHERE post_id = :id", params);
            jdbc.update("UPDATE koktelo.cocktails SET name_ko = :name, updated_at = :now WHERE recipe_post_id = :id",
                    params);
        }
        return true;
    }

    /** 댓글 결과를 쓴다. 그사이 고쳐졌거나 지워졌으면 false. */
    public boolean applyComment(CommentText read, String maskedBody, Instant now) {
        return jdbc.update("UPDATE koktelo.comments SET body = :body, ai_reviewed_at = :now "
                        + "WHERE id = :id AND updated_at = :read AND deleted_at IS NULL",
                times(now).addValue("id", read.id()).addValue("body", maskedBody)
                        .addValue("read", Timestamp.from(read.updatedAt()))) > 0;
    }

    /** 실패한 글을 다음 회차의 뒤쪽으로 민다. */
    public void markTried(Long postId, Instant now) {
        jdbc.update("UPDATE koktelo.posts SET ai_review_tried_at = :now WHERE id = :id",
                times(now).addValue("id", postId));
    }

    private static MapSqlParameterSource times(Instant now) {
        return new MapSqlParameterSource("now", Timestamp.from(now)).addValue("job", JOB);
    }

    /** 검사할 글자: 제목 · 본문 · (레시피 글이면) 칵테일 이름 · 조주법. */
    public record Texts(String title, String body, String recipeName, String instructions) {

        Texts map(java.util.function.UnaryOperator<String> mask) {
            return new Texts(mask.apply(title), mask.apply(body), mask.apply(recipeName), mask.apply(instructions));
        }
    }

    /** 점검할 댓글. */
    public record CommentText(long id, String body, Instant updatedAt) {
    }

    /** 글 하나와 그 글의 점검할 댓글. */
    public record Snapshot(Long postId, Instant updatedAt, Texts texts, List<CommentText> comments) {

        Snapshot withComments(List<CommentText> found) {
            return new Snapshot(postId, updatedAt, texts, List.copyOf(found));
        }
    }
}
