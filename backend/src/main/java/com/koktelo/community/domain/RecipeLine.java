package com.koktelo.community.domain;

import com.koktelo.catalog.domain.Ingredient;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;

/** 레시피 재료 한 줄(post_recipe_ingredients). 순서는 PostRecipe의 @OrderColumn(sort_order)이 정한다. */
@Embeddable
public class RecipeLine {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id", nullable = false)
    private Ingredient ingredient;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private String unit;

    protected RecipeLine() {
    }

    public RecipeLine(Ingredient ingredient, BigDecimal amount, String unit) {
        this.ingredient = ingredient;
        this.amount = amount;
        this.unit = unit;
    }

    public Ingredient getIngredient() {
        return ingredient;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getUnit() {
        return unit;
    }
}
