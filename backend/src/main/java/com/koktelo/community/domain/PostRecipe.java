package com.koktelo.community.domain;

import com.koktelo.catalog.domain.CocktailCategory;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * 레시피 글의 구조화된 레시피(글당 1개, PK = post_id). 글과 유저 도감 상세가 이 데이터를 함께 쓴다(1-Pager 003 A1).
 * 조주법은 줄바꿈으로 단계를 나눠 저장한다. 재료는 (post_id, sort_order) 기본키에 맞춰 @OrderColumn으로 매핑한다.
 */
@Entity
@Table(name = "post_recipes")
public class PostRecipe {

    static final String STEP_SEPARATOR = "\n";
    public static final String ABV_NONE = "none";
    public static final String ABV_PENDING = "pending";
    public static final String CENSOR_PENDING = "pending";
    static final String CENSOR_MASKED = "masked";

    @Id
    @Column(name = "post_id")
    private Long postId;

    @Column(nullable = false)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private CocktailCategory category;

    @Column(precision = 5, scale = 2)
    private BigDecimal abv;

    /** true면 EXAONE이 재료 · 분량으로 계산한 추정 도수(V12) */
    @Column(name = "abv_estimated", nullable = false)
    private boolean abvEstimated;

    /** none · pending · done · failed. 계산 작업 상태는 AbvStore가 JDBC로 바꾼다 */
    @Column(name = "abv_state", nullable = false)
    private String abvState = ABV_NONE;

    @Column(name = "abv_attempts", nullable = false)
    private int abvAttempts;

    /** none · pending · clean · masked · failed(V14). 검사 작업 상태는 CensorStore가 JDBC로 바꾼다 */
    @Column(name = "censor_state", nullable = false)
    private String censorState = CENSOR_PENDING;

    @Column(name = "censor_attempts", nullable = false)
    private int censorAttempts;

    @Column(nullable = false, columnDefinition = "text")
    private String instructions;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "post_recipe_ingredients", joinColumns = @JoinColumn(name = "post_id"))
    @OrderColumn(name = "sort_order")
    private List<RecipeLine> lines = new ArrayList<>();

    protected PostRecipe() {
    }

    public static PostRecipe of(Long postId, RecipeContent content) {
        PostRecipe recipe = new PostRecipe();
        recipe.postId = postId;
        recipe.replace(content);
        return recipe;
    }

    public void replace(RecipeContent content) {
        this.name = content.name();
        this.category = content.category();
        // 도수를 비워 두면 공식으로 바로 추정하고 EXAONE이 다시 계산한다(1-Pager 018). 적으면 그 값을 그대로 쓴다.
        boolean blank = content.abv() == null;
        this.abv = blank ? AbvFormula.estimate(content.lines()) : content.abv();
        this.abvEstimated = blank;
        this.abvState = blank ? ABV_PENDING : ABV_NONE;
        this.abvAttempts = 0;
        // 고친 글은 욕설 검사를 다시 받는다
        this.censorState = CENSOR_PENDING;
        this.censorAttempts = 0;
        this.instructions = String.join(STEP_SEPARATOR, content.steps());
        this.lines.clear();
        this.lines.addAll(content.lines());
    }

    public List<String> steps() {
        return List.of(instructions.split(STEP_SEPARATOR));
    }

    public Long getPostId() {
        return postId;
    }

    public String getName() {
        return name;
    }

    public CocktailCategory getCategory() {
        return category;
    }

    public BigDecimal getAbv() {
        return abv;
    }

    public boolean isAbvEstimated() {
        return abvEstimated;
    }

    /** 도수 계산을 기다리는 중인지(저장 뒤 EXAONE 작업 대상) */
    public boolean isAbvPending() {
        return ABV_PENDING.equals(abvState);
    }

    /** 욕설 검사를 기다리는 중인지(저장 뒤 CensorWorker 대상) */
    public boolean isCensorPending() {
        return CENSOR_PENDING.equals(censorState);
    }

    /** AI가 욕설을 찾아 가렸는지 */
    public boolean isCensorMasked() {
        return CENSOR_MASKED.equals(censorState);
    }

    public List<RecipeLine> getLines() {
        return List.copyOf(lines);
    }

    /** 검증 · slug 해석이 끝난 레시피 입력. */
    public record RecipeContent(
            String name, CocktailCategory category, BigDecimal abv, List<RecipeLine> lines, List<String> steps) {
    }
}
