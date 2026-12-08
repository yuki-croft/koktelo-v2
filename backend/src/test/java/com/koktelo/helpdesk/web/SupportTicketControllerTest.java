package com.koktelo.helpdesk.web;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.helpdesk.dto.SupportDtos.TicketComment;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.service.SupportTicketService;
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
import org.springframework.test.web.servlet.ResultActions;

/** /support/tickets HTTP 계약: JWT 필요, 201 { id } + Location, 입력 검증, 목록 · 상세 모양, 404. */
@WebMvcTest(SupportTicketController.class)
@WebSecurityTestSupport
class SupportTicketControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private SupportTicketService ticketService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L, 0);
    }

    @Test
    void requiresLogin() throws Exception {
        mockMvc.perform(get("/api/v1/support/tickets")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/support/tickets/3")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/support/tickets").contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"t\",\"body\":\"b\"}")).andExpect(status().isUnauthorized());
    }

    @Test
    void createsTicketWithStrippedInput() throws Exception {
        given(ticketService.create(7L, "로그인 문의", "비밀번호를 잊었어요")).willReturn(12L);

        send("{\"title\":\" 로그인 문의 \",\"body\":\"\\n비밀번호를 잊었어요 \"}")
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, "/api/v1/support/tickets/12"))
                .andExpect(jsonPath("$.id").value("12"));
    }

    @Test
    void validatesTitleAndBody() throws Exception {
        send("{\"title\":\"  \",\"body\":\"내용\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("title"));
        send("{\"title\":\"" + "가".repeat(121) + "\",\"body\":\"내용\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("title"));
        send("{\"title\":\"제목\",\"body\":\"" + "가".repeat(5001) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("body"));
    }

    @Test
    void listHasSummaryShape() throws Exception {
        given(ticketService.list(7L, 0, 20)).willReturn(new PageResponse<>(List.of(
                new TicketSummary("12", "로그인 문의", "open", "pending", "2026-12-04T01:00:00Z")), 0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/support/tickets").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value("12"))
                .andExpect(jsonPath("$.items[0].state").value("open"))
                .andExpect(jsonPath("$.items[0].aiReplyState").value("pending"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void detailHasTicketShape() throws Exception {
        given(ticketService.detail(12L, 7L)).willReturn(new TicketDetail("12", "로그인 문의", "open", "complete",
                "2026-12-04T01:00:00Z", "비밀번호를 잊었어요", new Author("7", "민트"),
                List.of(new TicketComment("40", "ai", "재설정 메일을 보내 보세요.", "2026-12-04T01:00:30Z"))));

        mockMvc.perform(get("/api/v1/support/tickets/12").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.body").value("비밀번호를 잊었어요"))
                .andExpect(jsonPath("$.author.nickname").value("민트"))
                .andExpect(jsonPath("$.aiReplyState").value("complete"))
                .andExpect(jsonPath("$.comments[0].source").value("ai"))
                .andExpect(jsonPath("$.comments[0].id").value("40"));
    }

    @Test
    void othersOrMissingTicketIs404() throws Exception {
        given(ticketService.detail(9L, 7L)).willThrow(new ApiException(ErrorCode.TICKET_NOT_FOUND));

        mockMvc.perform(get("/api/v1/support/tickets/9").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TICKET_NOT_FOUND"));
    }

    private ResultActions send(String json) throws Exception {
        return mockMvc.perform(post("/api/v1/support/tickets").header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
