package com.koktelo.favorite.repository;

import com.koktelo.favorite.dto.FavoriteSummary;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 즐겨찾기 저장소(V6). 멱등 추가(ON CONFLICT)와 두 테이블을 섞은 최신순 목록(UNION ALL)이 필요해 SQL로 다룬다.
 * JdbcTemplate는 schema 기본값을 모르므로 테이블에 koktelo.를 붙인다. 트랜잭션은 JPA와 같은 연결을 쓴다.
 */
@Repository
public class FavoriteStore {

    private static final String LIST_SQL = """
            SELECT kind, slug, name, image_url, post_id, catalog_slug, created_at FROM (
                SELECT 'cocktail' AS kind, c.slug, c.name_ko AS name, c.image_url,
                       NULL::bigint AS post_id, NULL::varchar AS catalog_slug, f.created_at, c.id AS tie
                FROM koktelo.favorite_cocktails f
                JOIN koktelo.cocktails c ON c.id = f.cocktail_id
                WHERE f.user_id = :userId
                UNION ALL
                SELECT 'recipe', NULL, r.name,
                       CASE WHEN p.image_media_id IS NULL THEN NULL ELSE '/api/v1/media/' || p.image_media_id END,
                       p.id, cc.slug, f.created_at, p.id
                FROM koktelo.favorite_recipes f
                JOIN koktelo.posts p ON p.id = f.post_id AND p.deleted_at IS NULL AND p.hidden = FALSE
                JOIN koktelo.post_recipes r ON r.post_id = p.id
                LEFT JOIN koktelo.cocktails cc ON cc.recipe_post_id = p.id
                WHERE f.user_id = :userId
            ) favorites
            ORDER BY created_at DESC, kind, tie DESC
            LIMIT :limit OFFSET :offset
            """;
    private static final String COUNT_SQL = """
            SELECT (SELECT count(*) FROM koktelo.favorite_cocktails WHERE user_id = :userId)
                 + (SELECT count(*) FROM koktelo.favorite_recipes f
                    JOIN koktelo.posts p ON p.id = f.post_id AND p.deleted_at IS NULL AND p.hidden = FALSE
                    JOIN koktelo.post_recipes r ON r.post_id = p.id
                    WHERE f.user_id = :userId)
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public FavoriteStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 이미 있으면 아무것도 하지 않는다(PUT 멱등). */
    public void addCocktail(Long userId, Long cocktailId) {
        jdbc.update("INSERT INTO koktelo.favorite_cocktails (user_id, cocktail_id) VALUES (:userId, :cocktailId) "
                + "ON CONFLICT DO NOTHING", params(userId).addValue("cocktailId", cocktailId));
    }

    /** 없으면 아무것도 하지 않는다(DELETE 멱등). */
    public void removeCocktail(Long userId, Long cocktailId) {
        jdbc.update("DELETE FROM koktelo.favorite_cocktails WHERE user_id = :userId AND cocktail_id = :cocktailId",
                params(userId).addValue("cocktailId", cocktailId));
    }

    /** 유저 레시피(원본 글) 즐겨찾기. 이미 있으면 아무것도 하지 않는다. */
    public void addRecipe(Long userId, Long postId) {
        jdbc.update("INSERT INTO koktelo.favorite_recipes (user_id, post_id) VALUES (:userId, :postId) "
                + "ON CONFLICT DO NOTHING", params(userId).addValue("postId", postId));
    }

    public void removeRecipe(Long userId, Long postId) {
        jdbc.update("DELETE FROM koktelo.favorite_recipes WHERE user_id = :userId AND post_id = :postId",
                params(userId).addValue("postId", postId));
    }

    /** 주어진 slug 중 이 사용자가 즐겨찾기한 공식 칵테일. 도감 목록 한 페이지(최대 100개) 단위로 부른다. */
    public Set<String> favoriteCocktailSlugs(Long userId, Collection<String> slugs) {
        List<String> found = jdbc.queryForList(
                "SELECT c.slug FROM koktelo.favorite_cocktails f JOIN koktelo.cocktails c ON c.id = f.cocktail_id "
                        + "WHERE f.user_id = :userId AND c.slug IN (:slugs)",
                params(userId).addValue("slugs", slugs), String.class);
        return new HashSet<>(found);
    }

    public List<FavoriteSummary> page(Long userId, long offset, int limit) {
        return jdbc.query(LIST_SQL, params(userId).addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> toSummary(rs));
    }

    public long count(Long userId) {
        Long total = jdbc.queryForObject(COUNT_SQL, params(userId), Long.class);
        return total == null ? 0 : total;
    }

    private static FavoriteSummary toSummary(ResultSet rs) throws SQLException {
        if ("cocktail".equals(rs.getString("kind"))) {
            return FavoriteSummary.cocktail(rs.getString("slug"), rs.getString("name"), rs.getString("image_url"));
        }
        return FavoriteSummary.recipe(String.valueOf(rs.getLong("post_id")), rs.getString("name"),
                rs.getString("image_url"), rs.getString("catalog_slug"));
    }

    private static MapSqlParameterSource params(Long userId) {
        return new MapSqlParameterSource("userId", userId);
    }
}
