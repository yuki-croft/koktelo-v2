package com.koktelo.admin.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.helpdesk.dto.SupportDtos.TicketComment;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.service.AdminSupportService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** /admin/support/tickets HTTP 계약: 권한, 목록 필터 · 기간(KST, 양 끝 포함), 상세, 운영팀 답변, 상태 변경. */
@WebMvcTest(AdminSupportController.class)
@WebSecurityTestSupport
class AdminSupportControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private AdminSupportService supportService;

    private String member;
    private String admin;

    @BeforeEach
    void users() {
        TestUsers.active(userRepository, 7L, UserRole.MEMBER);
        TestUsers.active(userRepository, 8L, UserRole.ADMIN);
        member = "Bearer " + accessTokenIssuer.issue(7L, 0);
        admin = "Bearer " + accessTokenIssuer.issue(8L, 0);
    }

    @Test
    void memberIsForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/admin/support/tickets").header(HttpHeaders.AUTHORIZATION, member))
                .andExpect(status().isForbidden());
    }

    @Test
    void listConvertsKstDatesToHalfOpenRange() throws Exception {
        KstDateRange range = new KstDateRange(Instant.parse("2026-12-01T15:00:00Z"),
                Instant.parse("2026-12-04T15:00:00Z"));
        given(supportService.list("open", range, 0, 20)).willReturn(new PageResponse<>(List.of(
                new TicketSummary("12", "로그인 문의", "open", "failed", "2026-12-03T01:00:00Z")), 0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/admin/support/tickets").param("state", "open").param("from", "2026-12-02")
                        .param("to", "2026-12-04").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].aiReplyState").value("failed"));
    }

    @Test
    void listRejectsBadFilters() throws Exception {
        mockMvc.perform(get("/api/v1/admin/support/tickets").param("state", "closed")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/v1/admin/support/tickets").param("from", "2026-13-01")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/v1/admin/support/tickets").param("from", "2026-12-05").param("to", "2026-12-04")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("DATE_RANGE_INVALID"));
    }

    @Test
    void detailHasTicketShape() throws Exception {
        given(supportService.detail(12L)).willReturn(new TicketDetail("12", "로그인 문의", "in_progress", "complete",
                "2026-12-03T01:00:00Z", "비밀번호를 잊었어요", new Author("7", "민트"), List.of(
                        new TicketComment("40", "ai", "메일을 확인해 보세요.", "2026-12-03T01:00:30Z"),
                        new TicketComment("41", "staff", "확인했어요.", "2026-12-03T02:00:00Z"))));

        mockMvc.perform(get("/api/v1/admin/support/tickets/12").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("in_progress"))
                .andExpect(jsonPath("$.comments[1].source").value("staff"));
    }

    @Test
    void replyCreatesStaffComment() throws Exception {
        given(supportService.reply(8L, 12L, "확인했어요.")).willReturn(41L);

        send(post("/api/v1/admin/support/tickets/12/comments"), "{\"body\":\" 확인했어요. \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("41"));
        send(post("/api/v1/admin/support/tickets/12/comments"), "{\"body\":\"" + "가".repeat(3001) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("body"));
    }

    @Test
    void changeStateAndMissingTicket() throws Exception {
        send(patch("/api/v1/admin/support/tickets/12"), "{\"state\":\"resolved\"}").andExpect(status().isNoContent());
        verify(supportService).changeState(12L, "resolved");

        send(patch("/api/v1/admin/support/tickets/12"), "{\"state\":\"done\"}").andExpect(status().isBadRequest());
        willThrow(new ApiException(ErrorCode.TICKET_NOT_FOUND)).given(supportService).changeState(eq(99L), any());
        send(patch("/api/v1/admin/support/tickets/99"), "{\"state\":\"open\"}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TICKET_NOT_FOUND"));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String json) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, admin)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
