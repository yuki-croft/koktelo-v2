package com.koktelo.media;

import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * 시연 레시피 사진 채우기의 DB 쪽(1-Pager 024). 사진이 없는 레시피 글마다 가장 비슷한 공식 칵테일을 고른다:
 * 재료 자카드 유사도(겹치는 재료 / 합친 재료) + 이름이 들어 있으면 1점.
 */
@Repository
public class DemoPhotoStore {

    private static final String CANDIDATES = """
            WITH targets AS (
                SELECT p.id, p.author_id, r.name
                FROM koktelo.posts p
                JOIN koktelo.boards b ON b.id = p.board_id
                JOIN koktelo.post_recipes r ON r.post_id = p.id
                WHERE b.kind = 'recipe' AND p.deleted_at IS NULL AND p.image_media_id IS NULL
            ), scores AS (
                SELECT t.id AS post_id, t.author_id, c.id AS cocktail_id, c.image_url,
                       count(*)::float / ((SELECT count(*) FROM koktelo.post_recipe_ingredients x WHERE x.post_id = t.id)
                           + (SELECT count(*) FROM koktelo.cocktail_ingredients y WHERE y.cocktail_id = c.id)
                           - count(*))
                       + CASE WHEN position(c.name_ko IN t.name) > 0 THEN 1 ELSE 0 END AS score
                FROM targets t
                JOIN koktelo.post_recipe_ingredients pi ON pi.post_id = t.id
                JOIN koktelo.cocktail_ingredients ci ON ci.ingredient_id = pi.ingredient_id
                JOIN koktelo.cocktails c ON c.id = ci.cocktail_id
                WHERE c.source = 'official' AND c.image_url LIKE 'https://www.thecocktaildb.com/%'
                GROUP BY t.id, t.author_id, t.name, c.id, c.image_url, c.name_ko
            )
            SELECT DISTINCT ON (post_id) post_id, author_id, image_url
            FROM scores ORDER BY post_id, score DESC, cocktail_id
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public DemoPhotoStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Candidate> candidates() {
        return jdbc.query(CANDIDATES, new MapSqlParameterSource(),
                (rs, rowNum) -> new Candidate(rs.getLong("post_id"), rs.getLong("author_id"), rs.getString("image_url")));
    }

    /** 글에 사진을 붙인다(그사이 사진이 생겼으면 false). updated_at은 바꾸지 않는다 — AI 점검이 다시 돌지 않게. */
    @Transactional
    public boolean attach(long postId, long mediaId) {
        MapSqlParameterSource params = new MapSqlParameterSource("post", postId).addValue("media", mediaId)
                .addValue("url", MediaUrls.of(mediaId));
        int updated = jdbc.update("UPDATE koktelo.posts SET image_media_id = :media "
                + "WHERE id = :post AND image_media_id IS NULL", params);
        if (updated > 0) {
            jdbc.update("UPDATE koktelo.media SET state = 'attached', state_changed_at = now() WHERE id = :media",
                    params);
            jdbc.update("UPDATE koktelo.cocktails SET image_url = :url, updated_at = now() WHERE recipe_post_id = :post",
                    params);
        }
        return updated > 0;
    }

    /** 붙이지 못한 media 행을 지운다. */
    public void deleteMedia(long mediaId) {
        jdbc.update("DELETE FROM koktelo.media WHERE id = :id", new MapSqlParameterSource("id", mediaId));
    }

    /** 사진 없는 레시피 글 하나와, 쓸 공식 칵테일 사진 주소. */
    public record Candidate(long postId, long authorId, String imageUrl) {
    }
}
