package com.koktelo.community.web;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.service.ReportService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** POST /reports HTTP 계약: JWT 필요, 201 { id }, 입력 검증, 404 · 409 · 400 오류 전달. */
@WebMvcTest(ReportController.class)
@WebSecurityTestSupport
class ReportControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private ReportService reportService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L, 0);
    }

    @Test
    void requiresLogin() throws Exception {
        mockMvc.perform(post("/api/v1/reports").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"postId\":\"5\",\"reason\":\"광고\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createsReportWithStrippedReason() throws Exception {
        given(reportService.report(7L, 5L, "광고 글이에요")).willReturn(31L);

        send("{\"postId\":\"5\",\"reason\":\"  광고 글이에요 \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("31"));
    }

    @Test
    void rejectsBlankOrLongReasonAndBadPostId() throws Exception {
        send("{\"postId\":\"5\",\"reason\":\"   \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("reason"));
        send("{\"postId\":\"5\",\"reason\":\"" + "가".repeat(501) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("reason"));
        send("{\"postId\":\"abc\",\"reason\":\"광고\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("postId"));
    }

    @Test
    void passesServiceErrors() throws Exception {
        given(reportService.report(7L, 5L, "광고")).willThrow(new ApiException(ErrorCode.REPORT_DUPLICATE));
        given(reportService.report(7L, 6L, "광고")).willThrow(new ApiException(ErrorCode.POST_NOT_FOUND));
        given(reportService.report(7L, 8L, "광고")).willThrow(new ApiException(ErrorCode.REPORT_OWN_POST));

        send("{\"postId\":\"5\",\"reason\":\"광고\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REPORT_DUPLICATE"));
        send("{\"postId\":\"6\",\"reason\":\"광고\"}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("POST_NOT_FOUND"));
        send("{\"postId\":\"8\",\"reason\":\"광고\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("REPORT_OWN_POST"));
    }

    private ResultActions send(String json) throws Exception {
        return mockMvc.perform(post("/api/v1/reports").header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
