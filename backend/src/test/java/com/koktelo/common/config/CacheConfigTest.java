package com.koktelo.common.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.domain.Ingredient;
import com.koktelo.catalog.repository.CocktailCategoryRepository;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.catalog.repository.IngredientCategoryRepository;
import com.koktelo.catalog.repository.IngredientRepository;
import com.koktelo.catalog.service.CatalogMetaService;
import com.koktelo.catalog.service.CocktailQueryService;
import com.koktelo.catalog.service.CocktailSearchCondition;
import com.koktelo.catalog.service.IngredientQueryService;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.BoardKind;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.repository.BoardRepository;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.PostViewerQuery;
import com.koktelo.community.service.BoardAdminService;
import com.koktelo.community.service.PostQueryService;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.CacheManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

/**
 * 조회 캐시(1-Pager 034). 실제 캐시 설정과 서비스에 저장소 대역을 붙여, 같은 조회가 DB를 몇 번 읽는지 센다.
 * 유저 레시피는 캐시하지 않고, 게시판 목록은 운영자가 바꾸면 비워야 한다.
 */
@SpringJUnitConfig(classes = {CacheConfig.class, CatalogMetaService.class, IngredientQueryService.class,
        CocktailQueryService.class, PostQueryService.class, BoardAdminService.class})
class CacheConfigTest {

    @MockitoBean
    private CocktailCategoryRepository cocktailCategories;

    @MockitoBean
    private IngredientCategoryRepository ingredientCategories;

    @MockitoBean
    private IngredientRepository ingredients;

    @MockitoBean
    private CocktailRepository cocktails;

    @MockitoBean
    private PostRepository posts;

    @MockitoBean
    private PostRecipeRepository recipes;

    @MockitoBean
    private BoardRepository boards;

    @MockitoBean
    private PostViewerQuery viewerQuery;

    @Autowired
    private CacheManager cacheManager;

    @Autowired
    private CatalogMetaService metaService;

    @Autowired
    private IngredientQueryService ingredientService;

    @Autowired
    private CocktailQueryService cocktailService;

    @Autowired
    private PostQueryService postQueryService;

    @Autowired
    private BoardAdminService boardAdminService;

    @BeforeEach
    void clearCaches() {
        cacheManager.getCacheNames().forEach(name -> cacheManager.getCache(name).clear());
    }

    @Test
    void filtersAreReadOnce() {
        when(cocktailCategories.findAllByOrderBySortOrderAsc()).thenReturn(List.of());
        when(ingredientCategories.findAllByOrderBySortOrderAsc()).thenReturn(List.of());

        metaService.filters();
        metaService.filters();

        verify(cocktailCategories, times(1)).findAllByOrderBySortOrderAsc();
        verify(ingredientCategories, times(1)).findAllByOrderBySortOrderAsc();
    }

    @Test
    void ingredientSearchIsCachedPerArguments() {
        when(ingredients.findAll(ArgumentMatchers.<Specification<Ingredient>>any(), any(Pageable.class)))
                .thenReturn(Page.empty());

        ingredientService.search("럼", null, 0, 20);
        ingredientService.search("럼", null, 0, 20);
        ingredientService.search("진", null, 0, 20);

        verify(ingredients, times(2)).findAll(ArgumentMatchers.<Specification<Ingredient>>any(), any(Pageable.class));
    }

    @Test
    void officialSearchIsCached() {
        when(cocktails.findAll(ArgumentMatchers.<Specification<Cocktail>>any(), any(Pageable.class)))
                .thenReturn(Page.empty());
        var official = new CocktailSearchCondition(CocktailSource.OFFICIAL, "모히토", null, null, null, null, null);

        cocktailService.search(official, 0, 20);
        cocktailService.search(official, 0, 20);

        verify(cocktails, times(1)).findAll(ArgumentMatchers.<Specification<Cocktail>>any(), any(Pageable.class));
    }

    @Test
    void communitySearchIsNotCached() {
        when(cocktails.findAll(ArgumentMatchers.<Specification<Cocktail>>any(), any(Pageable.class)))
                .thenReturn(Page.empty());
        var community = new CocktailSearchCondition(CocktailSource.COMMUNITY, "모히토", null, null, null, null, null);

        cocktailService.search(community, 0, 20);
        cocktailService.search(community, 0, 20);

        verify(cocktails, times(2)).findAll(ArgumentMatchers.<Specification<Cocktail>>any(), any(Pageable.class));
    }

    @Test
    void officialDetailIsCached() {
        Cocktail mojito = cocktail("mojito", CocktailSource.OFFICIAL);
        when(cocktails.findBySlug("mojito")).thenReturn(Optional.of(mojito));

        assertThat(cocktailService.detail("mojito").slug()).isEqualTo("mojito");
        cocktailService.detail("mojito");

        verify(cocktails, times(1)).findBySlug("mojito");
    }

    @Test
    void communityDetailIsNotStored() {
        Cocktail recipe = cocktail("recipe-7", CocktailSource.COMMUNITY);
        when(recipe.getRecipePostId()).thenReturn(7L);
        when(cocktails.findBySlug("recipe-7")).thenReturn(Optional.of(recipe));
        when(posts.findVisible(7L)).thenReturn(Optional.of(mock(Post.class)));
        PostRecipe body = mock(PostRecipe.class);
        when(body.getLines()).thenReturn(List.of());
        when(body.steps()).thenReturn(List.of());
        when(body.getPostId()).thenReturn(7L);
        when(recipes.findDetail(7L)).thenReturn(Optional.of(body));

        assertThat(cocktailService.detail("recipe-7").source()).isEqualTo("community");
        cocktailService.detail("recipe-7");

        // 글을 숨기거나 지우면 바로 404여야 하므로 매번 공개 여부를 다시 확인한다.
        verify(cocktails, times(2)).findBySlug("recipe-7");
        verify(posts, times(2)).findVisible(7L);
        assertThat(cacheManager.getCache(CacheConfig.OFFICIAL_COCKTAIL_DETAIL).get("recipe-7")).isNull();
    }

    @Test
    void boardsAreCachedUntilAdminChange() {
        Board free = Board.create("free", BoardKind.GENERAL, "자유", "", 1);
        when(boards.findAllByOrderBySortOrderAsc()).thenReturn(List.of(free));
        when(boards.findByKey("free")).thenReturn(Optional.of(free));

        postQueryService.boards();
        postQueryService.boards();
        verify(boards, times(1)).findAllByOrderBySortOrderAsc();

        boardAdminService.update("free", "자유 게시판", "", true);
        assertThat(postQueryService.boards()).extracting(board -> board.name()).containsExactly("자유 게시판");
        verify(boards, times(2)).findAllByOrderBySortOrderAsc();
    }

    private static Cocktail cocktail(String slug, CocktailSource source) {
        Cocktail cocktail = mock(Cocktail.class);
        when(cocktail.getSlug()).thenReturn(slug);
        when(cocktail.getSource()).thenReturn(source);
        when(cocktail.getIngredients()).thenReturn(List.of());
        return cocktail;
    }
}
