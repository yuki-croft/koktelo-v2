package com.koktelo.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cocktails")
public class Cocktail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private CocktailSource source;

    @Column(name = "name_ko", nullable = false)
    private String nameKo;

    @Column(name = "name_en")
    private String nameEn;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private CocktailCategory category;

    @Column(name = "is_alcoholic", nullable = false)
    private boolean alcoholic;

    @Column(precision = 5, scale = 2)
    private BigDecimal abv;

    @Column(name = "abv_estimated", nullable = false)
    private boolean abvEstimated;

    @Column(columnDefinition = "text")
    private String description;

    /** 공식 칵테일만 채운다. 유저 레시피는 post_recipes에서 읽는다(V5 ck_cocktails_source_link). */
    @Column(name = "instructions_ko", columnDefinition = "text")
    private String instructionsKo;

    @Column(name = "image_url")
    private String imageUrl;

    /** 유저 레시피의 원본 글(source=community). 공식 칵테일은 null. */
    @Column(name = "recipe_post_id", unique = true)
    private Long recipePostId;

    @OneToMany(mappedBy = "cocktail")
    @OrderBy("id.sortOrder ASC")
    private List<CocktailIngredient> ingredients = new ArrayList<>();

    protected Cocktail() {
    }

    /** 유저 레시피 도감 등록: 요약(이름 · 분류 · 도수)만 복사한다. 도수는 작성자 입력값이라 추정이 아니다. */
    public static Cocktail community(Long postId, String name, CocktailCategory category, BigDecimal abv,
            boolean abvEstimated) {
        Cocktail cocktail = new Cocktail();
        cocktail.slug = "recipe-" + postId;
        cocktail.source = CocktailSource.COMMUNITY;
        cocktail.recipePostId = postId;
        cocktail.alcoholic = alcoholicFor(abv);
        cocktail.syncSummary(name, category, abv, abvEstimated);
        return cocktail;
    }

    /** 원본 레시피가 바뀌면 요약을 같이 바꾼다(1-Pager 005 §2-A). */
    public void syncSummary(String name, CocktailCategory category, BigDecimal abv, boolean abvEstimated) {
        this.nameKo = name;
        this.category = category;
        this.abv = abv;
        this.abvEstimated = abvEstimated;
        this.alcoholic = alcoholicFor(abv);
    }

    /** 도수를 모르면 알코올로 분류한다. 도수가 있는 AbvStore.complete 경로도 같은 비교를 한다. */
    public static boolean alcoholicFor(BigDecimal abv) {
        return abv == null || abv.signum() > 0;
    }

    /** 유저 레시피 도감 행의 사진: 원본 글의 사진 주소(/api/v1/media/{id})를 따른다(1-Pager 020). */
    public void syncImage(String imageUrl) {
        if (source == CocktailSource.COMMUNITY) {
            this.imageUrl = imageUrl;
        }
    }

    public Long getRecipePostId() {
        return recipePostId;
    }

    public Long getId() {
        return id;
    }

    public String getSlug() {
        return slug;
    }

    public CocktailSource getSource() {
        return source;
    }

    public String getNameKo() {
        return nameKo;
    }

    public String getNameEn() {
        return nameEn;
    }

    public CocktailCategory getCategory() {
        return category;
    }

    public boolean isAlcoholic() {
        return alcoholic;
    }

    public BigDecimal getAbv() {
        return abv;
    }

    public boolean isAbvEstimated() {
        return abvEstimated;
    }

    public String getDescription() {
        return description;
    }

    public String getInstructionsKo() {
        return instructionsKo;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public List<CocktailIngredient> getIngredients() {
        return List.copyOf(ingredients);
    }
}
