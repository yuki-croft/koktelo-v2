-- 레시피 게시판 글은 항상 유저 레시피 도감에 있다(1-Pager 024). 아직 등록되지 않은 기존 레시피 글을 한 번에 등록한다.
-- Cocktail.community()와 같은 값: slug recipe-{글 ID}, 도수가 비었거나 0보다 크면 알코올, 사진은 글 사진 주소.
INSERT INTO koktelo.cocktails (slug, source, recipe_post_id, name_ko, category_id, is_alcoholic, abv, abv_estimated,
                               image_url)
SELECT 'recipe-' || p.id, 'community', p.id, r.name, r.category_id, (r.abv IS NULL OR r.abv > 0), r.abv,
       r.abv_estimated,
       CASE WHEN p.image_media_id IS NULL THEN NULL ELSE '/api/v1/media/' || p.image_media_id END
FROM koktelo.post_recipes r
JOIN koktelo.posts p ON p.id = r.post_id
JOIN koktelo.boards b ON b.id = p.board_id
WHERE b.kind = 'recipe'
  AND p.deleted_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM koktelo.cocktails c WHERE c.recipe_post_id = p.id);
