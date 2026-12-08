package com.koktelo.favorite.web;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.favorite.dto.FavoriteSummary;
import com.koktelo.favorite.service.FavoriteService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** /me/favorites HTTP 계약: JWT 필요, 204, 404, FavoriteSummary 유니언 모양, 페이지 검증. */
@WebMvcTest(FavoriteController.class)
@WebSecurityTestSupport
class FavoriteControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private FavoriteService favoriteService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L, 0);
    }

    @Test
    void requiresLogin() throws Exception {
        mockMvc.perform(get("/api/v1/me/favorites")).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/v1/me/favorites/mojito")).andExpect(status().isUnauthorized());
    }

    @Test
    void putAndDeleteReturn204() throws Exception {
        mockMvc.perform(put("/api/v1/me/favorites/mojito").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/v1/me/favorites/mojito").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());

        verify(favoriteService).addCocktail(7L, "mojito");
        verify(favoriteService).removeCocktail(7L, "mojito");
    }

    @Test
    void unknownCocktailIs404() throws Exception {
        willThrow(new ApiException(ErrorCode.COCKTAIL_NOT_FOUND)).given(favoriteService).addCocktail(7L, "nope");

        mockMvc.perform(put("/api/v1/me/favorites/nope").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("COCKTAIL_NOT_FOUND"));
    }

    @Test
    void listHasUnionShapePerKind() throws Exception {
        given(favoriteService.list(7L, 0, 20)).willReturn(new PageResponse<>(List.of(
                FavoriteSummary.cocktail("mojito", "모히토", "https://example.com/m.jpg"),
                FavoriteSummary.recipe("42", "유자 진 피즈", null, null)), 0, 20, 2, 1));

        mockMvc.perform(get("/api/v1/me/favorites").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].kind").value("cocktail"))
                .andExpect(jsonPath("$.items[0].slug").value("mojito"))
                .andExpect(jsonPath("$.items[0].postId").doesNotExist())
                .andExpect(jsonPath("$.items[1].kind").value("recipe"))
                .andExpect(jsonPath("$.items[1].postId").value("42"))
                .andExpect(jsonPath("$.items[1].catalogSlug").hasJsonPath())
                .andExpect(jsonPath("$.items[1].slug").doesNotExist())
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void rejectsBadPageSize() throws Exception {
        mockMvc.perform(get("/api/v1/me/favorites").param("size", "101").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("size"));
    }

    @Test
    void recipeFavoriteEndpointsReturn204() throws Exception {
        mockMvc.perform(put("/api/v1/me/favorites/recipes/42").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/v1/me/favorites/recipes/42").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());

        verify(favoriteService).addRecipe(7L, 42L);
        verify(favoriteService).removeRecipe(7L, 42L);
    }
}
