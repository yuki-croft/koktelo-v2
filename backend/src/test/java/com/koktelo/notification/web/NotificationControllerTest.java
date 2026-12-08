package com.koktelo.notification.web;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.notification.dto.NotificationResponse;
import com.koktelo.notification.service.NotificationService;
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

/** /me/notifications HTTP 계약: JWT 필요, Notification 모양, 페이지 검증, 읽음 204 · 404. */
@WebMvcTest(NotificationController.class)
@WebSecurityTestSupport
class NotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private NotificationService notificationService;

    private String bearer;

    @BeforeEach
    void loggedIn() {
        TestUsers.activeMember(userRepository, 7L);
        bearer = "Bearer " + accessTokenIssuer.issue(7L, 0);
    }

    @Test
    void requiresLogin() throws Exception {
        mockMvc.perform(get("/api/v1/me/notifications")).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/v1/me/notifications/3/read")).andExpect(status().isUnauthorized());
    }

    @Test
    void listHasContractShape() throws Exception {
        given(notificationService.list(7L, 0, 16)).willReturn(new PageResponse<>(List.of(
                new NotificationResponse("3", "새 댓글", "민트님: 맛있어요", "/community/posts/42",
                        "2026-12-04T01:02:03Z", false),
                new NotificationResponse("2", "문의 답변", "", null, "2026-12-03T01:02:03Z", true)), 0, 16, 2, 1));

        mockMvc.perform(get("/api/v1/me/notifications").param("size", "16").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value("3"))
                .andExpect(jsonPath("$.items[0].title").value("새 댓글"))
                .andExpect(jsonPath("$.items[0].targetPath").value("/community/posts/42"))
                .andExpect(jsonPath("$.items[0].createdAt").value("2026-12-04T01:02:03Z"))
                .andExpect(jsonPath("$.items[0].read").value(false))
                .andExpect(jsonPath("$.items[1].targetPath").hasJsonPath())
                .andExpect(jsonPath("$.items[1].read").value(true))
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void rejectsBadPageSize() throws Exception {
        mockMvc.perform(get("/api/v1/me/notifications").param("size", "101").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("size"));
    }

    @Test
    void markReadReturns204() throws Exception {
        mockMvc.perform(put("/api/v1/me/notifications/3/read").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());

        verify(notificationService).markRead(7L, 3L);
    }

    @Test
    void othersOrMissingNotificationIs404() throws Exception {
        willThrow(new ApiException(ErrorCode.NOTIFICATION_NOT_FOUND)).given(notificationService).markRead(7L, 9L);

        mockMvc.perform(put("/api/v1/me/notifications/9/read").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOTIFICATION_NOT_FOUND"));
    }
}
