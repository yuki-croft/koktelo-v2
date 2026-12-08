package com.koktelo.admin.web;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageResponse;
import com.koktelo.helpdesk.dto.SupportDtos.GroupStat;
import com.koktelo.helpdesk.dto.SupportDtos.SupportStatistics;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.service.SupportStatsService;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** /admin/support/stats HTTP 계약: 권한, SupportStatistics 모양, 기간 전달 · 역전 400, 근거 목록 · 404. */
@WebMvcTest(AdminSupportStatsController.class)
@WebSecurityTestSupport
class AdminSupportStatsControllerTest {

    private static final KstDateRange RANGE = new KstDateRange(Instant.parse("2026-11-30T15:00:00Z"),
            Instant.parse("2026-12-04T15:00:00Z"));

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private SupportStatsService statsService;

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
        mockMvc.perform(get("/api/v1/admin/support/stats").header(HttpHeaders.AUTHORIZATION, member))
                .andExpect(status().isForbidden());
    }

    @Test
    void statisticsShape() throws Exception {
        given(statsService.statistics(RANGE)).willReturn(new SupportStatistics(3, 1,
                List.of(new GroupStat("902", "앱 안정성", "앱이 꺼진다는 의견", 2))));

        mockMvc.perform(get("/api/v1/admin/support/stats").param("from", "2026-12-01").param("to", "2026-12-04")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTickets").value(3))
                .andExpect(jsonPath("$.unclassifiedCount").value(1))
                .andExpect(jsonPath("$.groups[0].id").value("902"))
                .andExpect(jsonPath("$.groups[0].ticketCount").value(2));
        mockMvc.perform(get("/api/v1/admin/support/stats").param("from", "2026-12-05").param("to", "2026-12-01")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("DATE_RANGE_INVALID"));
    }

    @Test
    void groupTicketsAnd404() throws Exception {
        given(statsService.groupTickets(902L, RANGE, 0, 20)).willReturn(new PageResponse<>(List.of(
                new TicketSummary("12", "앱 오류", "open", "complete", "2026-12-03T01:00:00Z")), 0, 20, 1, 1));
        given(statsService.groupTickets(5L, new KstDateRange(null, null), 0, 20))
                .willThrow(new ApiException(ErrorCode.OPINION_GROUP_NOT_FOUND));

        mockMvc.perform(get("/api/v1/admin/support/stats/groups/902/tickets").param("from", "2026-12-01")
                        .param("to", "2026-12-04").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value("12"));
        mockMvc.perform(get("/api/v1/admin/support/stats/groups/5/tickets").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("OPINION_GROUP_NOT_FOUND"));
    }
}
