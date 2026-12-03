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
        this.abv = content.abv();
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

    public List<RecipeLine> getLines() {
        return List.copyOf(lines);
    }

    /** 검증 · slug 해석이 끝난 레시피 입력. */
    public record RecipeContent(
            String name, CocktailCategory category, BigDecimal abv, List<RecipeLine> lines, List<String> steps) {
    }
}
