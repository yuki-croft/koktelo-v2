package com.koktelo.catalog;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.lessThan;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.emptyOrNullString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.service.AuthService;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.dto.PostInput.RecipeInput;
import com.koktelo.community.dto.PostInput.RecipeLineInput;
import com.koktelo.community.service.PostCommandService;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/**
 * 실제 PostgreSQL에 Flyway V1 · V2를 적용하고 도감 API를 끝까지 호출한다.
 * KOKTELO_IT_DB_URL이 있을 때만 실행한다. 운영 DB가 아닌 테스트 전용 DB(예: 별도 Supabase 프로젝트)를 넣는다.
 */
@SpringBootTest
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class CatalogDatabaseIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthService auth;

    @Autowired
    private PostCommandService posts;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void filtersHaveTenCocktailAndNineIngredientCategories() throws Exception {
        mockMvc.perform(get("/api/v1/meta/filters"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories.length()").value(10))
                .andExpect(jsonPath("$.ingredientCategories.length()").value(9));
    }

    @Test
    void officialCatalogAndIngredientTotals() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails"))
                .andExpect(jsonPath("$.totalElements").value(597));
        mockMvc.perform(get("/api/v1/ingredients"))
                .andExpect(jsonPath("$.totalElements").value(330));
    }

    @Test
    void searchesKoreanNameAndIngredientName() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails").param("q", "모히토"))
                .andExpect(jsonPath("$.items[*].slug", hasItem("mojito")));
        // 재료 이름(화이트 럼)으로도 찾는다.
        mockMvc.perform(get("/api/v1/cocktails").param("q", "화이트 럼"))
                .andExpect(jsonPath("$.items[*].slug", hasItem("mojito")));
    }

    @Test
    void searchFindsByIngredientName() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Long author = auth.signup("search-" + suffix + "@example.test", "srch_" + suffix, "secret123").getId();
        Long post = posts.create(author, new PostInput("recipes", "여름 음료", "재료로 찾는 레시피", null,
                new RecipeInput("여름 한 잔", "cocktail", BigDecimal.TEN,
                        List.of(new RecipeLineInput("light-rum", new BigDecimal("45"), "ml")), List.of("섞어요."))));

        mockMvc.perform(get("/api/v1/cocktails").param("source", "community").param("q", "화이트 럼").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].slug", hasItem("recipe-" + post)));
        mockMvc.perform(get("/api/v1/cocktails").param("q", "화이트 럼").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].slug", hasItem("mojito")));
    }

    @Test
    void abvRangeExcludesUpperBoundAndUnknownAbv() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails")
                        .param("abvMin", "10").param("abvMaxExclusive", "20").param("size", "100"))
                .andExpect(jsonPath("$.items", not(empty())))
                .andExpect(jsonPath("$.items[*].abv", everyItem(greaterThanOrEqualTo(10.0))))
                .andExpect(jsonPath("$.items[*].abv", everyItem(lessThan(20.0))));
    }

    @Test
    void nonAlcoholicFilterFindsZeroAbvDrinks() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails").param("abvMin", "0").param("abvMax", "0"))
                .andExpect(jsonPath("$.totalElements").value(28));
    }

    @Test
    void detailHasIngredientsStepsAndEstimatedAbv() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails/mojito"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("모히토"))
                .andExpect(jsonPath("$.abvEstimated").value(true))
                .andExpect(jsonPath("$.ingredients[0].ingredient.slug").value("light-rum"))
                .andExpect(jsonPath("$.ingredients[0].ingredient.description", not(emptyOrNullString())))
                .andExpect(jsonPath("$.instructions.length()").value(3));
    }

    @Test
    void ingredientDetailAndUnknownSlug() throws Exception {
        mockMvc.perform(get("/api/v1/ingredients/heavy-cream"))
                .andExpect(jsonPath("$.name").value("생크림"))
                .andExpect(jsonPath("$.category.slug").value("dairy-other"));
        mockMvc.perform(get("/api/v1/ingredients/does-not-exist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("INGREDIENT_NOT_FOUND"));
    }
}
