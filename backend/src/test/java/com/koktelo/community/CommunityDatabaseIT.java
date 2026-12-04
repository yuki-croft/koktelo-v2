package com.koktelo.community;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.koktelo.auth.service.AuthService;
import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.service.CocktailQueryService;
import com.koktelo.catalog.service.CocktailSearchCondition;
import com.koktelo.common.error.ApiException;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.dto.PostInput.RecipeInput;
import com.koktelo.community.dto.PostInput.RecipeLineInput;
import com.koktelo.community.service.CommentService;
import com.koktelo.community.service.CommunityCatalogService;
import com.koktelo.community.service.LikeService;
import com.koktelo.community.service.PostCommandService;
import com.koktelo.community.service.PostQueryService;
import com.koktelo.favorite.service.FavoriteService;
import com.koktelo.user.domain.User;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * 실제 JPA 매핑(ElementCollection · OrderColumn)과 SQL로 커뮤니티 1단계 전체 흐름을 확인한다:
 * 작성 → 목록 · 상세 → 레시피 수정 → 도감 등록 → 도감 목록 · 상세 → 삭제 후 도감에서도 사라짐.
 * 좋아요 · 레시피 즐겨찾기 · 댓글 → 상세 값과 개수, 글 수정이 좋아요 개수를 덮어쓰지 않는지(회귀, 1-Pager 006 A1).
 */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class CommunityDatabaseIT {

    @Autowired
    private AuthService authService;

    @Autowired
    private PostCommandService commandService;

    @Autowired
    private PostQueryService queryService;

    @Autowired
    private CommunityCatalogService catalogService;

    @Autowired
    private CocktailQueryService cocktailService;

    @Autowired
    private LikeService likeService;

    @Autowired
    private CommentService commentService;

    @Autowired
    private FavoriteService favoriteService;

    @Autowired
    private JdbcTemplate jdbc;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void recipePostLifecycleWithCatalog() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User author = authService.signup("post-" + suffix + "@example.com", "po_" + suffix, "secret123");
        List<String> ingredients = jdbc.queryForList(
                "SELECT slug FROM koktelo.ingredients ORDER BY id LIMIT 2", String.class);
        String category = jdbc.queryForObject(
                "SELECT slug FROM koktelo.cocktail_categories ORDER BY sort_order LIMIT 1", String.class);

        Long postId = commandService.create(author.getId(), input(category, ingredients.get(0), "45"));
        var detail = queryService.detail(postId, author.getId());
        assertThat(detail.canEdit()).isTrue();
        assertThat(detail.canRegister()).isTrue();
        assertThat(detail.recipe().ingredients()).hasSize(1);

        commandService.update(author.getId(), postId, input(category, ingredients.get(1), "30.5"));
        assertThat(queryService.detail(postId, null).recipe().ingredients())
                .extracting(line -> line.ingredientSlug()).containsExactly(ingredients.get(1));

        catalogService.register(author.getId(), postId);
        String slug = "recipe-" + postId;
        assertThat(queryService.detail(postId, author.getId()).catalogSlug()).isEqualTo(slug);
        assertThat(communitySlugs()).contains(slug);
        assertThat(cocktailService.detail(slug).ingredients().get(0).measure()).isEqualTo("30.5 ml");

        commandService.delete(author.getId(), postId);
        assertThat(communitySlugs()).doesNotContain(slug);
        assertThatThrownBy(() -> cocktailService.detail(slug)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> queryService.detail(postId, null)).isInstanceOf(ApiException.class);
    }

    @Test
    void likesFavoritesAndCommentsUpdateDetailAndCounts() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User author = authService.signup("ra-" + suffix + "@example.com", "ra_" + suffix, "secret123");
        User reader = authService.signup("rb-" + suffix + "@example.com", "rb_" + suffix, "secret123");
        String ingredient = jdbc.queryForObject("SELECT slug FROM koktelo.ingredients ORDER BY id LIMIT 1", String.class);
        String category = jdbc.queryForObject(
                "SELECT slug FROM koktelo.cocktail_categories ORDER BY sort_order LIMIT 1", String.class);
        Long postId = commandService.create(author.getId(), input(category, ingredient, "45"));

        likeService.like(reader.getId(), postId);
        likeService.like(reader.getId(), postId);
        favoriteService.addRecipe(reader.getId(), postId);
        commentService.create(reader.getId(), postId, "맛있어요");

        var detail = queryService.detail(postId, reader.getId());
        assertThat(detail.likedByMe()).isTrue();
        assertThat(detail.isRecipeFavorite()).isTrue();
        assertThat(detail.likeCount()).isEqualTo(1);
        assertThat(detail.commentCount()).isEqualTo(1);
        assertThat(favoriteService.list(reader.getId(), 0, 20).items()).hasSize(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM koktelo.notifications WHERE user_id = ?",
                Integer.class, author.getId())).isEqualTo(1);

        commandService.update(author.getId(), postId, input(category, ingredient, "50"));
        assertThat(queryService.detail(postId, null).likeCount()).isEqualTo(1);

        likeService.unlike(reader.getId(), postId);
        likeService.unlike(reader.getId(), postId);
        assertThat(queryService.detail(postId, null).likeCount()).isZero();
    }

    private List<String> communitySlugs() {
        var condition = new CocktailSearchCondition(CocktailSource.COMMUNITY, null, null, null, null, null, null);
        return cocktailService.search(condition, 0, 100).items().stream().map(item -> item.slug()).toList();
    }

    private static PostInput input(String category, String ingredient, String amount) {
        return new PostInput("recipes", "IT 레시피", "본문", null, new RecipeInput("IT 칵테일", category,
                new BigDecimal("12"), List.of(new RecipeLineInput(ingredient, new BigDecimal(amount), "ml")),
                List.of("섞습니다.", "따릅니다.")));
    }
}
