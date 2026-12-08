package com.koktelo.community.web;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommentDtos.CommentResponse;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.community.service.CommentService;
import com.koktelo.community.service.LikeService;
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

/** 댓글 · 좋아요 HTTP 계약: 목록 공개, 쓰기 JWT, 201 · 204, 댓글 검증, 404 전달. */
@WebMvcTest(ReactionController.class)
@WebSecurityTestSupport
class ReactionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private CommentService commentService;

    @MockitoBean
    private LikeService likeService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L, 0);
    }

    @Test
    void commentsArePublicWithContractShape() throws Exception {
        given(commentService.list(eq(5L), isNull(), eq(0), eq(20))).willReturn(new PageResponse<>(List.of(
                new CommentResponse("1", new Author("8", "바텐더"), "맛있어요", "2026-12-04T00:00:00Z", false)),
                0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/posts/5/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].author.nickname").value("바텐더"))
                .andExpect(jsonPath("$.items[0].canEdit").value(false))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void writingRequiresLogin() throws Exception {
        mockMvc.perform(post("/api/v1/posts/5/comments").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"hi\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/v1/posts/5/like")).andExpect(status().isUnauthorized());
        verifyNoInteractions(commentService, likeService);
    }

    @Test
    void commentReturns201AndTrimsBody() throws Exception {
        given(commentService.create(7L, 5L, "맛있어요")).willReturn(11L);

        mockMvc.perform(post("/api/v1/posts/5/comments").header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"  맛있어요 \"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("11"));
    }

    @Test
    void blankOrTooLongCommentIsFieldError() throws Exception {
        mockMvc.perform(post("/api/v1/posts/5/comments").header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("body"));
        mockMvc.perform(post("/api/v1/posts/5/comments").header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"" + "가".repeat(1001) + "\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(commentService);
    }

    @Test
    void likeAndUnlikeReturn204AndHiddenPostIs404() throws Exception {
        mockMvc.perform(put("/api/v1/posts/5/like").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/v1/posts/5/like").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());
        verify(likeService).like(7L, 5L);
        verify(likeService).unlike(7L, 5L);

        willThrow(new ApiException(ErrorCode.POST_NOT_FOUND)).given(likeService).like(7L, 9L);
        mockMvc.perform(put("/api/v1/posts/9/like").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("POST_NOT_FOUND"));
    }
}
