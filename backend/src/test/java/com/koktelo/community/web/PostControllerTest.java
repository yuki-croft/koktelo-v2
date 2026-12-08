package com.koktelo.community.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.community.dto.CommunityResponses.PostDetail;
import com.koktelo.community.dto.CommunityResponses.RecipeLineView;
import com.koktelo.community.dto.CommunityResponses.RecipeView;
import com.koktelo.community.service.CommunityCatalogService;
import com.koktelo.community.service.PostCommandService;
import com.koktelo.community.service.PostQueryService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** 글 API의 HTTP 계약: 권한, 입력 검증, 상태 코드, PostDetail 모양. 서비스는 대역. */
@WebMvcTest(PostController.class)
@WebSecurityTestSupport
class PostControllerTest {

    static final String RECIPE_POST = """
            {"board":"recipes","title":" 유자 진 피즈 ","body":"상큼해요","imageMediaId":null,
             "recipe":{"name":"유자 진 피즈","categorySlug":"cocktail","abv":12,
               "ingredients":[{"ingredientSlug":"gin","amount":45,"unit":"ml"}],
               "instructions":["잔에 얼음을 채웁니다.","재료를 섞습니다."]}}""";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private PostQueryService queryService;

    @MockitoBean
    private PostCommandService commandService;

    @MockitoBean
    private CommunityCatalogService catalogService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L, 0);
    }

    @Test
    void writingRequiresLoginButReadingDoesNot() throws Exception {
        mockMvc.perform(post("/api/v1/posts").contentType(MediaType.APPLICATION_JSON).content(RECIPE_POST))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/me/posts")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/boards")).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/posts").param("board", "questions").param("sort", "popular"))
                .andExpect(status().isOk());
        verify(queryService).list("questions", true, 0, 20);
    }

    @Test
    void createReturns201WithIdAndTrimmedTitle() throws Exception {
        given(commandService.create(eq(7L), any())).willReturn(42L);

        mockMvc.perform(post("/api/v1/posts").header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON).content(RECIPE_POST))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, "/api/v1/posts/42"))
                .andExpect(jsonPath("$.id").value("42"));
        verify(commandService).create(eq(7L), argThat(
                input -> input.title().equals("유자 진 피즈")));
    }

    @Test
    void invalidInputGivesFieldErrors() throws Exception {
        String bad = """
                {"board":"Free Board!","title":"","body":"b","imageMediaId":"abc",
                 "recipe":{"name":"x","categorySlug":"c","abv":101,"ingredients":[],"instructions":[" "]}}""";

        mockMvc.perform(post("/api/v1/posts").header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON).content(bad))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[?(@.field=='board')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field=='title')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field=='imageMediaId')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field=='recipe.abv')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field=='recipe.ingredients')]").exists());
    }

    @Test
    void serviceRulesMapToContractStatuses() throws Exception {
        willThrow(new ApiException(ErrorCode.FORBIDDEN)).given(commandService).delete(7L, 5L);
        willThrow(new ApiException(ErrorCode.POST_NOT_FOUND)).given(catalogService).register(7L, 6L);
        given(commandService.update(eq(7L), eq(8L), any())).willThrow(new ApiException(ErrorCode.BOARD_IMMUTABLE));

        mockMvc.perform(delete("/api/v1/posts/5").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/posts/6/catalog").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("POST_NOT_FOUND"));
        mockMvc.perform(patch("/api/v1/posts/8").header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON).content(RECIPE_POST))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BOARD_IMMUTABLE"));
    }

    @Test
    void deleteAndRegisterReturn204() throws Exception {
        mockMvc.perform(delete("/api/v1/posts/5").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());
        mockMvc.perform(put("/api/v1/posts/5/catalog").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());
        verify(commandService).delete(7L, 5L);
        verify(catalogService).register(7L, 5L);
    }

    @Test
    void anonymousDetailHasContractShape() throws Exception {
        given(queryService.detail(eq(42L), isNull())).willReturn(new PostDetail("42", "recipes", "유자 진 피즈",
                "상큼해요", new Author("7", "칵테일러"), null, "2026-12-04T00:00:00Z", 0, 0, null, "상큼해요",
                false, false, false, false, null,
                new RecipeView("유자 진 피즈", "cocktail", 12.0, false, false,
                        List.of(new RecipeLineView("gin", 45.0, "ml", "진")), List.of("섞습니다."), false)));

        mockMvc.perform(get("/api/v1/posts/42"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isRecipeFavorite").value(false))
                .andExpect(jsonPath("$.canRegister").value(false))
                .andExpect(jsonPath("$.catalogSlug").hasJsonPath())
                .andExpect(jsonPath("$.author.nickname").value("칵테일러"))
                .andExpect(jsonPath("$.recipe.ingredients[0].ingredientSlug").value("gin"))
                .andExpect(jsonPath("$.recipe.ingredients[0].amount").value(45.0));
    }

    @Test
    void loggedInDetailPassesViewerAndRejectsBadSort() throws Exception {
        mockMvc.perform(get("/api/v1/posts/42").header(HttpHeaders.AUTHORIZATION, bearer));
        verify(queryService).detail(42L, 7L);

        mockMvc.perform(get("/api/v1/posts").param("sort", "oldest"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("sort"));
    }
}
