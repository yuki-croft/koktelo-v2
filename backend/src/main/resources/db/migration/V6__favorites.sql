-- 즐겨찾기(1-Pager 003 §2-B). 공식 칵테일과 유저 레시피(원본 글 ID)를 나눈다.
-- 유저 레시피 즐겨찾기는 도감 공개 여부와 독립적이다(계약).

CREATE TABLE koktelo.favorite_cocktails (
    user_id     BIGINT      NOT NULL REFERENCES koktelo.users (id) ON DELETE CASCADE,
    cocktail_id BIGINT      NOT NULL REFERENCES koktelo.cocktails (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, cocktail_id)
);
CREATE INDEX idx_favorite_cocktails_cocktail ON koktelo.favorite_cocktails (cocktail_id);
CREATE INDEX idx_favorite_cocktails_user_latest ON koktelo.favorite_cocktails (user_id, created_at DESC);

CREATE TABLE koktelo.favorite_recipes (
    user_id    BIGINT      NOT NULL REFERENCES koktelo.users (id) ON DELETE CASCADE,
    post_id    BIGINT      NOT NULL REFERENCES koktelo.posts (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, post_id)
);
CREATE INDEX idx_favorite_recipes_post ON koktelo.favorite_recipes (post_id);
CREATE INDEX idx_favorite_recipes_user_latest ON koktelo.favorite_recipes (user_id, created_at DESC);

ALTER TABLE koktelo.favorite_cocktails ENABLE ROW LEVEL SECURITY;
ALTER TABLE koktelo.favorite_recipes   ENABLE ROW LEVEL SECURITY;
