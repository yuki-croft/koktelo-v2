package com.koktelo.community.abv;

import java.math.BigDecimal;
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
 * 레시피 도수 계산 작업 상태(V12 post_recipes.abv_*). 선점은 DB 임대로 하므로 서버가 여러 대여도 한 곳만 호출한다.
 * 저장할 때 abv_state = 'pending'이고 이번 시도 번호가 같을 때만 쓴다 — 계산 중에 작성자가 고친 값을 덮지 않는다.
 */
@Repository
public class AbvStore {

    private static final String CLAIMABLE = "abv_state = 'pending' AND abv_attempts < :maxAttempts "
            + "AND (abv_updated_at IS NULL OR abv_updated_at < :leaseStart)";

    private final NamedParameterJdbcTemplate jdbc;

    public AbvStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 선점에 성공하면 이번 시도 번호, 다른 곳이 처리 중이거나 끝났으면 비어 있다. */
    public Optional<Integer> claim(Long postId, Instant now, Duration lease, int maxAttempts) {
        List<Integer> attempt = jdbc.queryForList("UPDATE koktelo.post_recipes "
                        + "SET abv_attempts = abv_attempts + 1, abv_updated_at = :now "
                        + "WHERE post_id = :id AND " + CLAIMABLE + " RETURNING abv_attempts",
                window(now, lease, maxAttempts).addValue("id", postId), Integer.class);
        return attempt.stream().findFirst();
    }

    /** 프롬프트 재료: 재료 이름 · 재료 도수 · 양 · 단위(입력 순서). */
    public List<Line> lines(Long postId) {
        return jdbc.query("SELECT i.name_ko, i.name_en, i.abv, l.amount, l.unit "
                        + "FROM koktelo.post_recipe_ingredients l JOIN koktelo.ingredients i ON i.id = l.ingredient_id "
                        + "WHERE l.post_id = :id ORDER BY l.sort_order",
                new MapSqlParameterSource("id", postId),
                (rs, rowNum) -> new Line(rs.getString("name_ko"), rs.getString("name_en"), rs.getBigDecimal("abv"),
                        rs.getBigDecimal("amount"), rs.getString("unit")));
    }

    /** 계산한 도수를 레시피와(등록돼 있으면) 도감 행에 함께 쓴다. 상태가 바뀌었으면 false. */
    @Transactional
    public boolean complete(Long postId, int attempt, BigDecimal abv, Instant now) {
        MapSqlParameterSource params = new MapSqlParameterSource("id", postId).addValue("attempt", attempt)
                .addValue("abv", abv).addValue("now", Timestamp.from(now));
        int updated = jdbc.update("UPDATE koktelo.post_recipes SET abv = :abv, abv_estimated = TRUE, "
                + "abv_state = 'done', abv_updated_at = :now "
                + "WHERE post_id = :id AND abv_state = 'pending' AND abv_attempts = :attempt", params);
        if (updated == 0) {
            return false;
        }
        // 이 경로의 도수는 항상 있다. is_alcoholic 규칙은 Cocktail.alcoholicFor와 같다.
        jdbc.update("UPDATE koktelo.cocktails SET abv = :abv, abv_estimated = TRUE, is_alcoholic = (:abv > 0), "
                + "updated_at = :now WHERE recipe_post_id = :id", params);
        return true;
    }

    public void fail(Long postId, int attempt, Instant now) {
        jdbc.update("UPDATE koktelo.post_recipes SET abv_state = 'failed', abv_updated_at = :now "
                        + "WHERE post_id = :id AND abv_state = 'pending' AND abv_attempts = :attempt",
                new MapSqlParameterSource("id", postId).addValue("attempt", attempt)
                        .addValue("now", Timestamp.from(now)));
    }

    /** 점검 작업이 다시 시도할 레시피(오래 기다린 순). */
    public List<Long> retryable(Instant now, Duration lease, int maxAttempts, int limit) {
        return jdbc.queryForList("SELECT post_id FROM koktelo.post_recipes WHERE " + CLAIMABLE
                        + " ORDER BY abv_updated_at NULLS FIRST LIMIT :limit",
                window(now, lease, maxAttempts).addValue("limit", limit), Long.class);
    }

    /** 시도를 다 썼는데 pending으로 남은 레시피(마지막 시도 중 서버 중단)를 failed로 정리한다. */
    public int failExhausted(Instant now, Duration lease, int maxAttempts) {
        return jdbc.update("UPDATE koktelo.post_recipes SET abv_state = 'failed', abv_updated_at = :now "
                        + "WHERE abv_state = 'pending' AND abv_attempts >= :maxAttempts AND abv_updated_at < :leaseStart",
                window(now, lease, maxAttempts));
    }

    private static MapSqlParameterSource window(Instant now, Duration lease, int maxAttempts) {
        return new MapSqlParameterSource("now", Timestamp.from(now))
                .addValue("leaseStart", Timestamp.from(now.minus(lease)))
                .addValue("maxAttempts", maxAttempts);
    }

    /** 레시피 재료 한 줄. abv는 재료 도수(없으면 null). */
    public record Line(String nameKo, String nameEn, BigDecimal abv, BigDecimal amount, String unit) {
    }
}
