package com.koktelo.community.service;

import com.koktelo.community.censor.ProfanityFilter;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.BDDMockito.given;

import com.koktelo.catalog.domain.CocktailCategory;
import com.koktelo.catalog.domain.Ingredient;
import com.koktelo.catalog.repository.CocktailCategoryRepository;
import com.koktelo.catalog.repository.IngredientRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.BoardKind;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.dto.PostInput.RecipeInput;
import com.koktelo.community.dto.PostInput.RecipeLineInput;
import com.koktelo.community.repository.BoardRepository;
import com.koktelo.community.repository.PostViewerQuery;
import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

/** 게시판별 레시피 규칙, slug 해석, 조주법 정리 · 길이(1-Pager 005 §2-C). */
@ExtendWith(MockitoExtension.class)
class PostInputResolverTest {

    @Mock
    private BoardRepository boardRepository;

    @Mock
    private CocktailCategoryRepository categoryRepository;

    @Mock
    private IngredientRepository ingredientRepository;

    @Mock
    private PostViewerQuery viewerQuery;

    /** 실제 사전을 쓰는 1차 욕설 필터(1-Pager 022) */
    @Spy
    private ProfanityFilter profanity = new ProfanityFilter();

    @InjectMocks
    private PostInputResolver resolver;

    private static final Board RECIPE = Board.create("recipes", BoardKind.RECIPE, "레시피", "", 1);
    private static final Board GENERAL = Board.create("questions", BoardKind.GENERAL, "질문", "", 2);

    @Test
    void questionsRejectRecipeAndRecipesRequireIt() {
        assertThat(resolver.recipe(GENERAL, null)).isNull();
        assertCode(() -> resolver.recipe(GENERAL, recipe("gin")), ErrorCode.RECIPE_NOT_ALLOWED);
        assertCode(() -> resolver.recipe(RECIPE, null), ErrorCode.RECIPE_REQUIRED);
    }

    @Test
    void unknownCategoryAndIngredientAreRejected() {
        given(categoryRepository.findBySlug("cocktail")).willReturn(Optional.empty());
        assertCode(() -> resolver.recipe(RECIPE, recipe("gin")), ErrorCode.UNKNOWN_CATEGORY);

        given(categoryRepository.findBySlug("cocktail")).willReturn(Optional.of(Mockito.mock(CocktailCategory.class)));
        given(ingredientRepository.findAllBySlugIn(anyCollection())).willReturn(List.of());
        assertCode(() -> resolver.recipe(RECIPE, recipe("nope")), ErrorCode.UNKNOWN_INGREDIENT);
    }

    @Test
    void resolvesLinesInInputOrder() {
        given(categoryRepository.findBySlug("cocktail")).willReturn(Optional.of(Mockito.mock(CocktailCategory.class)));
        Ingredient gin = ingredient("gin");
        given(ingredientRepository.findAllBySlugIn(anyCollection())).willReturn(List.of(gin));

        var content = resolver.recipe(RECIPE, recipe("gin"));

        assertThat(content.lines()).hasSize(1);
        assertThat(content.lines().get(0).getIngredient()).isSameAs(gin);
        assertThat(content.steps()).containsExactly("섞습니다.");
    }

    @Test
    void stepsFlattenNewlinesAndLimitJoinedLength() {
        assertThat(PostInputResolver.steps(List.of(" 잔을\n차갑게 ", "섞기"))).containsExactly("잔을 차갑게", "섞기");

        List<String> tooLong = Collections.nCopies(9, "가".repeat(500));
        assertCode(() -> PostInputResolver.steps(tooLong), ErrorCode.RECIPE_TOO_LONG);
    }

    @Test
    void othersMediaIsRejected() {
        given(viewerQuery.mediaOwnedBy(3L, 7L)).willReturn(false);
        var input = new PostInput("questions", "t", "b", "3", null);

        assertCode(() -> resolver.content(input, 7L), ErrorCode.MEDIA_INVALID);
    }

    private static RecipeInput recipe(String ingredientSlug) {
        return new RecipeInput("유자 진 피즈", "cocktail", BigDecimal.TEN,
                List.of(new RecipeLineInput(ingredientSlug, new BigDecimal("45"), "ml")), List.of("섞습니다."));
    }

    private static Ingredient ingredient(String slug) {
        Ingredient ingredient = Mockito.mock(Ingredient.class);
        given(ingredient.getSlug()).willReturn(slug);
        return ingredient;
    }

    private static void assertCode(ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).extracting(exception -> ((ApiException) exception).errorCode()).isEqualTo(code);
    }
}
