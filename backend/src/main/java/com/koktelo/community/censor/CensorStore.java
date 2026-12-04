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
 * 레시피 글 욕설 검사 작업 상태(V14 post_recipes.censor_*). 도수 계산(AbvStore)과 같은 DB 임대 선점이다.
 * 결과는 censor_state = 'pending'이고 이번 시도 번호가 같을 때만 쓴다 — 검사 중에 작성자가 고친 글을 덮지 않는다.
 */
@Repository
public class CensorStore {

    private static final String CLAIMABLE = "censor_state = 'pending' AND censor_attempts < :maxAttempts "
            + "AND (censor_updated_at IS NULL OR censor_updated_at < :leaseStart)";

    private final NamedParameterJdbcTemplate jdbc;

    public CensorStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 선점에 성공하면 이번 시도 번호, 다른 곳이 처리 중이거나 끝났으면 비어 있다. */
    public Optional<Integer> claim(Long postId, Instant now, Duration lease, int maxAttempts) {
        List<Integer> attempt = jdbc.queryForList("UPDATE koktelo.post_recipes "
                        + "SET censor_attempts = censor_attempts + 1, censor_updated_at = :now "
                        + "WHERE post_id = :id AND " + CLAIMABLE + " RETURNING censor_attempts",
                window(now, lease, maxAttempts).addValue("id", postId), Integer.class);
        return attempt.stream().findFirst();
    }

    /** 검사할 글: 제목 · 본문 · 칵테일 이름 · 조주법. 글이 지워졌으면 비어 있다. */
    public Optional<Texts> texts(Long postId) {
        return jdbc.query("SELECT p.title, p.body, r.name, r.instructions FROM koktelo.posts p "
                                + "JOIN koktelo.post_recipes r ON r.post_id = p.id "
                                + "WHERE p.id = :id AND p.deleted_at IS NULL",
                        new MapSqlParameterSource("id", postId),
                        (rs, rowNum) -> new Texts(rs.getString("title"), rs.getString("body"),
                                rs.getString("name"), rs.getString("instructions")))
                .stream().findFirst();
    }

    /** 욕설이 없으면 clean만 쓴다. 상태가 바뀌었으면 false. */
    public boolean markClean(Long postId, int attempt, Instant now) {
        return jdbc.update("UPDATE koktelo.post_recipes SET censor_state = 'clean', censor_updated_at = :now "
                + "WHERE post_id = :id AND censor_state = 'pending' AND censor_attempts = :attempt",
                guard(postId, attempt, now)) > 0;
    }

    /** 가린 글을 글 · 레시피와(등록돼 있으면) 도감 이름에 함께 쓴다. 상태가 바뀌었으면 false. */
    @Transactional
    public boolean applyMasked(Long postId, int attempt, Texts masked, Instant now) {
        MapSqlParameterSource params = guard(postId, attempt, now).addValue("name", masked.recipeName())
                .addValue("instructions", masked.instructions()).addValue("title", masked.title())
                .addValue("body", masked.body());
        int updated = jdbc.update("UPDATE koktelo.post_recipes SET censor_state = 'masked', censor_updated_at = :now, "
                + "name = :name, instructions = :instructions "
                + "WHERE post_id = :id AND censor_state = 'pending' AND censor_attempts = :attempt", params);
        if (updated == 0) {
            return false;
        }
        jdbc.update("UPDATE koktelo.posts SET title = :title, body = :body WHERE id = :id", params);
        jdbc.update("UPDATE koktelo.cocktails SET name_ko = :name, updated_at = :now WHERE recipe_post_id = :id", params);
        return true;
    }

    public void fail(Long postId, int attempt, Instant now) {
        jdbc.update("UPDATE koktelo.post_recipes SET censor_state = 'failed', censor_updated_at = :now "
                + "WHERE post_id = :id AND censor_state = 'pending' AND censor_attempts = :attempt",
                guard(postId, attempt, now));
    }

    /** 점검 작업이 다시 시도할 글(오래 기다린 순). */
    public List<Long> retryable(Instant now, Duration lease, int maxAttempts, int limit) {
        return jdbc.queryForList("SELECT post_id FROM koktelo.post_recipes WHERE " + CLAIMABLE
                        + " ORDER BY censor_updated_at NULLS FIRST LIMIT :limit",
                window(now, lease, maxAttempts).addValue("limit", limit), Long.class);
    }

    /** 시도를 다 썼는데 pending으로 남은 글(마지막 시도 중 서버 중단)을 failed로 정리한다. */
    public int failExhausted(Instant now, Duration lease, int maxAttempts) {
        return jdbc.update("UPDATE koktelo.post_recipes SET censor_state = 'failed', censor_updated_at = :now "
                        + "WHERE censor_state = 'pending' AND censor_attempts >= :maxAttempts "
                        + "AND censor_updated_at < :leaseStart",
                window(now, lease, maxAttempts));
    }

    private static MapSqlParameterSource guard(Long postId, int attempt, Instant now) {
        return new MapSqlParameterSource("id", postId).addValue("attempt", attempt)
                .addValue("now", Timestamp.from(now));
    }

    private static MapSqlParameterSource window(Instant now, Duration lease, int maxAttempts) {
        return new MapSqlParameterSource("now", Timestamp.from(now))
                .addValue("leaseStart", Timestamp.from(now.minus(lease)))
                .addValue("maxAttempts", maxAttempts);
    }

    /** 검사 대상 글. */
    public record Texts(String title, String body, String recipeName, String instructions) {

        Texts masked(ProfanityMasker masker) {
            return new Texts(masker.mask(title), masker.mask(body), masker.mask(recipeName),
                    masker.mask(instructions));
        }

        boolean differsFrom(Texts other) {
            return !equals(other);
        }
    }
}
