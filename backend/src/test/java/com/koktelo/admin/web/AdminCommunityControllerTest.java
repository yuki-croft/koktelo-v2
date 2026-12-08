package com.koktelo.admin.web;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.community.dto.CommunityResponses.BoardResponse;
import com.koktelo.community.dto.ModerationDtos.AdminReport;
import com.koktelo.community.dto.ModerationDtos.AdminReportDetail;
import com.koktelo.community.dto.ModerationDtos.BoardCreateInput;
import com.koktelo.community.dto.ModerationDtos.ManagedPost;
import com.koktelo.community.dto.ModerationDtos.ReportSnapshot;
import com.koktelo.community.service.BoardAdminService;
import com.koktelo.community.service.CommunityModerationService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** 관리자 커뮤니티 운영 HTTP 계약: 권한(401 · 403 · admin · master), 응답 모양, 입력 검증, 404 전달. */
@WebMvcTest(AdminCommunityController.class)
@WebSecurityTestSupport
class AdminCommunityControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private CommunityModerationService moderationService;

    @MockitoBean
    private BoardAdminService boardService;

    private String member;
    private String admin;
    private String master;

    @BeforeEach
    void users() {
        TestUsers.active(userRepository, 7L, UserRole.MEMBER);
        TestUsers.active(userRepository, 8L, UserRole.ADMIN);
        TestUsers.active(userRepository, 9L, UserRole.MASTER);
        member = "Bearer " + accessTokenIssuer.issue(7L, 0);
        admin = "Bearer " + accessTokenIssuer.issue(8L, 0);
        master = "Bearer " + accessTokenIssuer.issue(9L, 0);
    }

    @Test
    void onlyAdminAndMasterMayEnter() throws Exception {
        given(boardService.boards()).willReturn(List.of());

        mockMvc.perform(get("/api/v1/admin/boards")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/boards").header(HttpHeaders.AUTHORIZATION, member))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        mockMvc.perform(get("/api/v1/admin/boards").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/admin/boards").header(HttpHeaders.AUTHORIZATION, master))
                .andExpect(status().isOk());
    }

    @Test
    void postsAreFlatManagedPosts() throws Exception {
        given(moderationService.posts("진", 0, 16)).willReturn(new PageResponse<>(List.of(new ManagedPost("5",
                "recipes", "유자 진 피즈", "요약", new Author("3", "민트"), null, "2026-12-04T01:00:00Z", 2, 1,
                "recipe-5", true)), 0, 16, 1, 1));

        mockMvc.perform(get("/api/v1/admin/posts").param("q", "진").param("size", "16")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value("5"))
                .andExpect(jsonPath("$.items[0].author.nickname").value("민트"))
                .andExpect(jsonPath("$.items[0].catalogSlug").value("recipe-5"))
                .andExpect(jsonPath("$.items[0].hidden").value(true));
    }

    @Test
    void hidePostReturns204AndRequiresHiddenValue() throws Exception {
        send(patch("/api/v1/admin/posts/5"), "{\"hidden\":true}").andExpect(status().isNoContent());
        verify(moderationService).setHidden(5L, true);

        send(patch("/api/v1/admin/posts/5"), "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("hidden"));
    }

    @Test
    void reportsFilterByStateAndValidateIt() throws Exception {
        given(moderationService.reports("open", 0, 20)).willReturn(new PageResponse<>(List.of(new AdminReport("31",
                "5", "유자 진 피즈", "광고", "2026-12-04T01:00:00Z", "open")), 0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/admin/reports").param("state", "open").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].postTitle").value("유자 진 피즈"))
                .andExpect(jsonPath("$.items[0].state").value("open"));
        mockMvc.perform(get("/api/v1/admin/reports").param("state", "closed").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("state"));
    }

    @Test
    void changeReportStatePassesAdminIdAnd404() throws Exception {
        send(patch("/api/v1/admin/reports/31"), "{\"state\":\"actioned\"}").andExpect(status().isNoContent());
        verify(moderationService).changeReportState(8L, 31L, "actioned");

        willThrow(new ApiException(ErrorCode.REPORT_NOT_FOUND)).given(moderationService)
                .changeReportState(8L, 99L, "dismissed");
        send(patch("/api/v1/admin/reports/99"), "{\"state\":\"dismissed\"}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("REPORT_NOT_FOUND"));
        send(patch("/api/v1/admin/reports/31"), "{\"state\":\"deleted\"}").andExpect(status().isBadRequest());
    }

    @Test
    void cannotReopenReport() throws Exception {
        send(patch("/api/v1/admin/reports/31"), "{\"state\":\"open\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[0].field").value("state"));
        verifyNoInteractions(moderationService);
    }

    @Test
    void alreadyHandledReportReturnsItsCurrentState() throws Exception {
        ErrorCode error = ErrorCode.REPORT_ALREADY_HANDLED;
        willThrow(new ApiException(error, error.message(), Map.of("state", "dismissed")))
                .given(moderationService).changeReportState(8L, 31L, "actioned");

        send(patch("/api/v1/admin/reports/31"), "{\"state\":\"actioned\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REPORT_ALREADY_HANDLED"))
                .andExpect(jsonPath("$.state").value("dismissed"));
    }

    @Test
    void reportDetailShowsPriorEvidenceForHiddenPost() throws Exception {
        String timestamp = "2026-12-04T01:00:00Z";
        given(moderationService.reportDetail(31L)).willReturn(new AdminReportDetail("31", "5",
                "광고", "actioned", timestamp, timestamp, "hidden", "수정한 제목",
                "captured", new ReportSnapshot("원래 제목", "원래 본문", "19", null, timestamp)));

        mockMvc.perform(get("/api/v1/admin/reports/31").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.postStatus").value("hidden"))
                .andExpect(jsonPath("$.currentTitle").value("수정한 제목"))
                .andExpect(jsonPath("$.snapshotStatus").value("captured"))
                .andExpect(jsonPath("$.snapshot.title").value("원래 제목"))
                .andExpect(jsonPath("$.snapshot.body").value("원래 본문"))
                .andExpect(jsonPath("$.snapshot.imageMediaId").value("19"))
                .andExpect(jsonPath("$.snapshot.capturedAt").value(timestamp));
    }

    @Test
    void boardsListAndUpdate() throws Exception {
        given(boardService.boards()).willReturn(List.of(new BoardResponse("recipes", "recipe", "레시피", "나눠요", true)));

        mockMvc.perform(get("/api/v1/admin/boards").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(jsonPath("$[0].key").value("recipes"))
                .andExpect(jsonPath("$[0].enabled").value(true));
        send(patch("/api/v1/admin/boards/recipes"), "{\"name\":\" 레시피 \",\"description\":\" 설명 \",\"enabled\":false}")
                .andExpect(status().isNoContent());
        verify(boardService).update("recipes", "레시피", "설명", false);

        send(patch("/api/v1/admin/boards/recipes"), "{\"name\":\"\",\"enabled\":true}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("name"));
        send(patch("/api/v1/admin/boards/recipes"), "{\"name\":\"" + "가".repeat(41) + "\",\"enabled\":true}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void createBoard() throws Exception {
        given(boardService.create(new BoardCreateInput("free", "general", "자유", "아무 이야기")))
                .willReturn(new BoardResponse("free", "general", "자유", "아무 이야기", true));

        send(post("/api/v1/admin/boards"),
                "{\"key\":\"free\",\"kind\":\"general\",\"name\":\"자유\",\"description\":\"아무 이야기\"}")
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, "/api/v1/admin/boards/free"))
                .andExpect(jsonPath("$.kind").value("general"));

        send(post("/api/v1/admin/boards"), "{\"key\":\"Free Board\",\"kind\":\"general\",\"name\":\"자유\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("key"));

        given(boardService.create(new BoardCreateInput("recipes", "recipe", "레시피", null)))
                .willThrow(new ApiException(ErrorCode.BOARD_KEY_TAKEN));
        send(post("/api/v1/admin/boards"), "{\"key\":\"recipes\",\"kind\":\"recipe\",\"name\":\"레시피\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BOARD_KEY_TAKEN"));
    }

    private ResultActions send(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String json)
            throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, admin)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
