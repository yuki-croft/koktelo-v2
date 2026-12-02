package com.koktelo.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

/** 칵테일의 재료 한 줄. 기본 키는 (cocktail_id, sort_order)다. */
@Entity
@Table(name = "cocktail_ingredients")
public class CocktailIngredient {

    @EmbeddedId
    private Key id;

    @MapsId("cocktailId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cocktail_id")
    private Cocktail cocktail;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id", nullable = false)
    private Ingredient ingredient;

    @Column(nullable = false)
    private String measure;

    protected CocktailIngredient() {
    }

    public int getSortOrder() {
        return id.sortOrder;
    }

    public Cocktail getCocktail() {
        return cocktail;
    }

    public Ingredient getIngredient() {
        return ingredient;
    }

    public String getMeasure() {
        return measure;
    }

    @Embeddable
    public static class Key implements Serializable {

        @Column(name = "cocktail_id")
        private Long cocktailId;

        @Column(name = "sort_order")
        private int sortOrder;

        protected Key() {
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) {
                return true;
            }
            if (!(other instanceof Key that)) {
                return false;
            }
            return sortOrder == that.sortOrder && Objects.equals(cocktailId, that.cocktailId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(cocktailId, sortOrder);
        }
    }
}
