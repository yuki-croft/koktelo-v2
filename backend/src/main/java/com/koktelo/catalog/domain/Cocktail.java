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

    @Column(name = "instructions_ko", nullable = false, columnDefinition = "text")
    private String instructionsKo;

    @Column(name = "image_url")
    private String imageUrl;

    @OneToMany(mappedBy = "cocktail")
    @OrderBy("id.sortOrder ASC")
    private List<CocktailIngredient> ingredients = new ArrayList<>();

    protected Cocktail() {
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
