package com.koktelo.catalog.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.dto.CatalogDtos.CocktailSummary;
import com.koktelo.catalog.dto.CatalogDtos.Taxonomy;
import com.koktelo.catalog.service.CatalogMetaService;
import com.koktelo.catalog.service.CocktailQueryService;
import com.koktelo.catalog.service.CocktailSearchCondition;
import com.koktelo.catalog.service.IngredientQueryService;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.favorite.service.FavoriteService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** 도감 API의 HTTP 계약: 응답 모양, 입력 검증, 오류 형식. 서비스는 대역으로 바꾼다. */
@WebMvcTest(CatalogController.class)
@WebSecurityTestSupport
class CatalogControllerTest {

    private static final CocktailSummary MOJITO = new CocktailSummary(
            "mojito", "모히토", "Mojito", "official", new Taxonomy("cocktail", "칵테일"),
            15.4, true, "https://example.com/mojito.jpg", false);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CatalogMetaService metaService;

    @MockitoBean
    private CocktailQueryService cocktailService;

    @MockitoBean
    private IngredientQueryService ingredientService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private FavoriteService favoriteService;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @Test
    void listsCocktailsInContractShapeWithoutLogin() throws Exception {
        given(cocktailService.search(any(), eq(0), eq(20)))
                .willReturn(new PageResponse<>(List.of(MOJITO), 0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/cocktails").param("q", "유자+진").param("abvMin", "10"))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(jsonPath("$.items[0].slug").value("mojito"))
                .andExpect(jsonPath("$.items[0].category.slug").value("cocktail"))
                .andExpect(jsonPath("$.items[0].abv").value(15.4))
                .andExpect(jsonPath("$.items[0].abvEstimated").value(true))
                .andExpect(jsonPath("$.items[0].isFavorite").value(false))
                .andExpect(jsonPath("$.items[0].favorite").doesNotExist())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.totalPages").value(1));

        ArgumentCaptor<CocktailSearchCondition> condition = ArgumentCaptor.forClass(CocktailSearchCondition.class);
        verify(cocktailService).search(condition.capture(), eq(0), eq(20));
        assertThat(condition.getValue().source()).isEqualTo(CocktailSource.OFFICIAL);
        assertThat(condition.getValue().keyword()).isEqualTo("유자+진");
        assertThat(condition.getValue().abvMin()).isEqualByComparingTo(BigDecimal.TEN);
    }

    @Test
    void rejectsAbvOutOfRangeWithFieldError() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails").param("abvMin", "150"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[0].field").value("abvMin"));
    }

    @Test
    void rejectsNonNumericPage() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails").param("page", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[0].field").value("page"));
    }

    @Test
    void rejectsUnknownSource() throws Exception {
        mockMvc.perform(get("/api/v1/cocktails").param("source", "all"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("source"));
    }

    @Test
    void rejectsTooLargePageSize() throws Exception {
        mockMvc.perform(get("/api/v1/ingredients").param("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("size"));
    }

    @Test
    void unknownCocktailIs404Json() throws Exception {
        given(cocktailService.detail("nope")).willThrow(new ApiException(ErrorCode.COCKTAIL_NOT_FOUND));

        mockMvc.perform(get("/api/v1/cocktails/nope"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("COCKTAIL_NOT_FOUND"));
    }

    @Test
    void unexpectedFailureHidesInternalsAs500() throws Exception {
        given(cocktailService.detail("boom")).willThrow(new IllegalStateException("db password=secret"));

        mockMvc.perform(get("/api/v1/cocktails/boom"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                .andExpect(jsonPath("$.detail").value(ErrorCode.INTERNAL_ERROR.message()));
    }

    @Test
    void anonymousListHasNoFavoritesAndSkipsLookup() throws Exception {
        given(cocktailService.search(any(), eq(0), eq(20)))
                .willReturn(new PageResponse<>(List.of(MOJITO), 0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/cocktails"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].isFavorite").value(false));
        verifyNoInteractions(favoriteService);
    }

    @Test
    /** 회귀(2026-12-04): 사용자별 응답이 no-store를 잃으면 안 된다(직접 쓴 private, no-cache가 기본값을 덮어썼다). */
    void loggedInListMarksFavoritesAndIsNotStored() throws Exception {
        TestUsers.activeMember(userRepository, 7L);
        given(cocktailService.search(any(), eq(0), eq(20)))
                .willReturn(new PageResponse<>(List.of(MOJITO), 0, 20, 1, 1));
        given(favoriteService.favoriteSlugs(eq(7L), anyCollection())).willReturn(Set.of("mojito"));

        mockMvc.perform(get("/api/v1/cocktails")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessTokenIssuer.issue(7L, 0)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].isFavorite").value(true))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")));
    }
}
