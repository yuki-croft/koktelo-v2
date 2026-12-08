package com.koktelo.community;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.koktelo.auth.service.AuthService;
import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.service.CocktailQueryService;
import com.koktelo.catalog.service.CocktailSearchCondition;
import com.koktelo.common.error.ApiException;
import com.koktelo.community.abv.AbvStore;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.dto.PostInput.RecipeInput;
import com.koktelo.community.dto.PostInput.RecipeLineInput;
import com.koktelo.community.service.CommentService;
import com.koktelo.community.service.CommunityModerationService;
import com.koktelo.community.service.CommunityCatalogService;
import com.koktelo.community.service.LikeService;
import com.koktelo.community.service.PostCommandService;
import com.koktelo.community.service.PostQueryService;
import com.koktelo.community.service.ReportService;
import com.koktelo.favorite.service.FavoriteService;
import com.koktelo.notification.service.NotificationService;
import com.koktelo.user.domain.User;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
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
    private NotificationService notificationService;

    @Autowired
    private ReportService reportService;

    @Autowired
    private CommunityModerationService moderationService;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private AbvStore abvStore;

    @Autowired
    private Clock clock;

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
        // 레시피 게시판 글은 쓰는 즉시 유저 도감에 올라간다(1-Pager 024)
        String slug = "recipe-" + postId;
        assertThat(detail.catalogSlug()).isEqualTo(slug);
        assertThat(detail.canRegister()).isFalse();
        assertThat(detail.recipe().ingredients()).hasSize(1);

        commandService.update(author.getId(), postId, input(category, ingredients.get(1), "30.5"));
        assertThat(queryService.detail(postId, null).recipe().ingredients())
                .extracting(line -> line.ingredientSlug()).containsExactly(ingredients.get(1));

        assertThatThrownBy(() -> catalogService.register(author.getId(), postId)).isInstanceOf(ApiException.class);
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
        assertCommentNotification(author.getId(), reader.getId(), postId);
        assertSingleOpenReport(reader.getId(), postId);

        commandService.update(author.getId(), postId, input(category, ingredient, "50"));
        assertThat(queryService.detail(postId, null).likeCount()).isEqualTo(1);

        likeService.unlike(reader.getId(), postId);
        likeService.unlike(reader.getId(), postId);
        assertThat(queryService.detail(postId, null).likeCount()).isZero();
    }

    @Test
    void actionedReportHidesPostAndCatalogUntilRestored() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User author = authService.signup("ma-" + suffix + "@example.com", "ma_" + suffix, "secret123");
        User staff = authService.signup("ms-" + suffix + "@example.com", "ms_" + suffix, "secret123");
        String ingredient = jdbc.queryForObject("SELECT slug FROM koktelo.ingredients ORDER BY id LIMIT 1", String.class);
        String category = jdbc.queryForObject(
                "SELECT slug FROM koktelo.cocktail_categories ORDER BY sort_order LIMIT 1", String.class);
        Long postId = commandService.create(author.getId(), input(category, ingredient, "45"));
        Long reportId = reportService.report(staff.getId(), postId, "부적절한 글");

        moderationService.changeReportState(staff.getId(), reportId, "actioned");
        assertThatThrownBy(() -> queryService.detail(postId, null)).isInstanceOf(ApiException.class);
        assertThat(communitySlugs()).doesNotContain("recipe-" + postId);
        assertThat(moderationService.posts("IT 레시피", 0, 100).items())
                .anySatisfy(p -> assertThat(p.id()).isEqualTo(String.valueOf(postId)));

        moderationService.setHidden(postId, false);
        assertThat(queryService.detail(postId, null).id()).isEqualTo(String.valueOf(postId));
        assertThat(communitySlugs()).contains("recipe-" + postId);
    }

    @Test
    void alcoholicFollowsManualAbv() {
        Long author = abvAuthor();
        Long post = commandService.create(author, abvRecipe(BigDecimal.ZERO));
        assertThat(isAlcoholic(post)).isFalse();

        commandService.update(author, post, abvRecipe(new BigDecimal("12")));
        assertThat(isAlcoholic(post)).isTrue();
        commandService.update(author, post, abvRecipe(BigDecimal.ZERO));
        assertThat(isAlcoholic(post)).isFalse();
    }

    @Test
    void alcoholicFollowsAiAbv() {
        Long author = abvAuthor();
        Long post = commandService.create(author, abvRecipe(null));
        Instant firstCalculation = clock.instant();
        assertThat(queryService.detail(post, author).recipe().abvPending()).isTrue();
        assertThat(isAlcoholic(post)).isTrue();
        completeAbv(post, BigDecimal.ZERO, firstCalculation);
        assertThat(isAlcoholic(post)).isFalse();

        commandService.update(author, post, abvRecipe(null));
        assertThat(queryService.detail(post, author).recipe().abvPending()).isTrue();
        assertThat(isAlcoholic(post)).isTrue();
        // 다시 계산할 때 이전 계산의 선점 기간이 지난 시점으로 진행한다.
        completeAbv(post, new BigDecimal("12"), firstCalculation.plus(Duration.ofMinutes(3)));
        assertThat(isAlcoholic(post)).isTrue();
    }

    private void completeAbv(Long post, BigDecimal abv, Instant now) {
        int attempt = abvStore.claim(post, now, Duration.ofMinutes(2), 3).orElseThrow();
        assertThat(abvStore.complete(post, attempt, abv, now)).isTrue();
    }

    private boolean isAlcoholic(Long post) {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT is_alcoholic FROM koktelo.cocktails WHERE recipe_post_id = ?",
                Boolean.class, post));
    }

    private Long abvAuthor() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        return authService.signup("abv-" + suffix + "@example.test", "abv_" + suffix, "secret123").getId();
    }

    private static PostInput abvRecipe(BigDecimal abv) {
        return new PostInput("recipes", "도수 테스트", "본문", null, new RecipeInput("도수 테스트 레시피",
                "cocktail", abv, List.of(new RecipeLineInput("light-rum", new BigDecimal("45"), "ml")), List.of("섞어요.")));
    }

    private void assertCommentNotification(Long authorId, Long readerId, Long postId) {
        var notes = notificationService.list(authorId, 0, 20);
        assertThat(notes.totalElements()).isEqualTo(1);
        var note = notes.items().get(0);
        assertThat(note.read()).isFalse();
        assertThat(note.targetPath()).isEqualTo("/community/posts/" + postId);
        Long noteId = Long.valueOf(note.id());

        assertThatThrownBy(() -> notificationService.markRead(readerId, noteId)).isInstanceOf(ApiException.class);
        notificationService.markRead(authorId, noteId);
        notificationService.markRead(authorId, noteId);
        assertThat(notificationService.list(authorId, 0, 20).items().get(0).read()).isTrue();
    }

    private void assertSingleOpenReport(Long readerId, Long postId) {
        reportService.report(readerId, postId, "광고 글");
        assertThatThrownBy(() -> reportService.report(readerId, postId, "또 신고")).isInstanceOf(ApiException.class);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM koktelo.reports WHERE post_id = ? AND state = 'open'",
                Integer.class, postId)).isEqualTo(1);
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
