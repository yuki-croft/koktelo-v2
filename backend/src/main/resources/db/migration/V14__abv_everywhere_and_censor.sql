-- 1-Pager 018: 모든 칵테일에 도수를 둔다 · 유저 레시피 AI 욕설 검열 상태.

-- 1) 공식 도감에서 계량을 읽지 못해 도수가 비었던 15개. 재료 도수 × 양으로 추정(abv.py 기준, 양이 '적당량'이면
--    술 · 액체 30ml, 잔을 채우는 재료 90ml, '0.25 잔'은 240ml 잔 기준, 단위 없는 숫자는 oz로 본다).
UPDATE koktelo.cocktails AS c
SET abv = v.abv, abv_estimated = TRUE, updated_at = now()
FROM (VALUES
    ('11666', 13.4), ('11985', 28.1), ('12752', 55.2), ('13066', 12.3), ('13162', 9.4),
    ('13675', 9.5), ('13807', 20.7), ('14181', 18.3), ('14466', 25.0), ('15691', 1.7),
    ('15825', 7.1), ('15951', 16.2), ('16202', 6.0), ('16991', 22.1), ('17105', 9.4)
) AS v (external_id, abv)
WHERE c.external_id = v.external_id AND c.abv IS NULL;

-- 무알코올인데 비어 있는 행은 0%
UPDATE koktelo.cocktails SET abv = 0, abv_estimated = TRUE, updated_at = now()
WHERE abv IS NULL AND is_alcoholic = FALSE;

-- 2) 유저 레시피: 도수가 빈 레시피에 공식 계산값을 먼저 넣고(AbvFormula와 같은 단위 표), EXAONE이 다시 다듬게 한다.
WITH lines AS (
    SELECT l.post_id, COALESCE(i.abv, 0) AS strength,
           CASE lower(btrim(l.unit))
               WHEN 'ml' THEN l.amount
               WHEN 'cl' THEN l.amount * 10
               WHEN 'l' THEN l.amount * 1000
               WHEN 'oz' THEN l.amount * 30
               WHEN '온스' THEN l.amount * 30
               WHEN 'shot' THEN l.amount * 30
               WHEN '샷' THEN l.amount * 30
               WHEN 'part' THEN l.amount * 30
               WHEN '파트' THEN l.amount * 30
               WHEN 'jigger' THEN l.amount * 45
               WHEN 'tsp' THEN l.amount * 5
               WHEN '티스푼' THEN l.amount * 5
               WHEN 'tbsp' THEN l.amount * 15
               WHEN '큰술' THEN l.amount * 15
               WHEN 'dash' THEN l.amount * 1
               WHEN '대시' THEN l.amount * 1
               WHEN 'drop' THEN l.amount * 0.05
               WHEN '방울' THEN l.amount * 0.05
               WHEN 'splash' THEN l.amount * 7
               WHEN '스플래시' THEN l.amount * 7
               WHEN 'cup' THEN l.amount * 240
               WHEN '컵' THEN l.amount * 240
               WHEN '잔' THEN l.amount * 240
               WHEN 'top' THEN 90
               WHEN '가득' THEN 90
               WHEN '적당량' THEN 30
               WHEN '개' THEN 0
               WHEN '조각' THEN 0
               WHEN '장' THEN 0
               WHEN '잎' THEN 0
               WHEN 'g' THEN 0
               WHEN 'piece' THEN 0
               WHEN 'slice' THEN 0
               WHEN 'wedge' THEN 0
               WHEN 'leaf' THEN 0
               ELSE 30
           END AS ml
    FROM koktelo.post_recipe_ingredients l
    JOIN koktelo.ingredients i ON i.id = l.ingredient_id
), calc AS (
    SELECT post_id,
           COALESCE(round(SUM(ml * strength) / NULLIF(SUM(ml), 0), 1), 0) AS abv
    FROM lines
    GROUP BY post_id
)
UPDATE koktelo.post_recipes AS r
SET abv = LEAST(calc.abv, 100), abv_estimated = TRUE, abv_state = 'pending', abv_attempts = 0, abv_updated_at = NULL
FROM calc
WHERE r.post_id = calc.post_id AND r.abv IS NULL;

UPDATE koktelo.cocktails AS c
SET abv = r.abv, abv_estimated = TRUE, is_alcoholic = (r.abv > 0), updated_at = now()
FROM koktelo.post_recipes AS r
WHERE c.recipe_post_id = r.post_id AND c.abv IS NULL AND r.abv IS NOT NULL;

-- 3) 욕설 검열 상태(레시피 글). none: 대상 아님 · pending: 검사 대기 · clean: 문제 없음 · masked: 가림 · failed: 3번 실패
ALTER TABLE koktelo.post_recipes
    ADD COLUMN censor_state      VARCHAR(10) NOT NULL DEFAULT 'none',
    ADD COLUMN censor_attempts   INT         NOT NULL DEFAULT 0,
    ADD COLUMN censor_updated_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_post_recipes_censor_state
        CHECK (censor_state IN ('none', 'pending', 'clean', 'masked', 'failed'));

-- 이미 올라온 레시피 글도 한 번 검사한다
UPDATE koktelo.post_recipes SET censor_state = 'pending';

CREATE INDEX idx_post_recipes_censor_pending ON koktelo.post_recipes (censor_updated_at NULLS FIRST)
    WHERE censor_state = 'pending';
