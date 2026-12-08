package com.koktelo.admin.web;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.web.PageResponse;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.dto.AdminUserDtos.ManagedUser;
import com.koktelo.user.dto.AdminUserDtos.ModerationAction;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.UserModerationService;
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

/** /admin/users HTTP 계약: 권한(일반 403, role 변경은 마스터만), 응답 모양, 입력 검증. */
@WebMvcTest(AdminUserController.class)
@WebSecurityTestSupport
class AdminUserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private UserModerationService moderationService;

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
    void memberIsForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/admin/users").header(HttpHeaders.AUTHORIZATION, member))
                .andExpect(status().isForbidden());
    }

    @Test
    void listHasManagedUserShapeAndRoleFilter() throws Exception {
        given(moderationService.list("민트", "staff", 0, 16)).willReturn(new PageResponse<>(List.of(new ManagedUser(
                "8", "민트", "mint@example.com", "admin", "2026-12-01T00:00:00Z", "suspended",
                "2026-12-10T09:00:00Z")), 0, 16, 1, 1));

        mockMvc.perform(get("/api/v1/admin/users").param("q", "민트").param("role", "staff").param("size", "16")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].role").value("admin"))
                .andExpect(jsonPath("$.items[0].joinedAt").value("2026-12-01T00:00:00Z"))
                .andExpect(jsonPath("$.items[0].status").value("suspended"))
                .andExpect(jsonPath("$.items[0].suspendedUntil").value("2026-12-10T09:00:00Z"));
        mockMvc.perform(get("/api/v1/admin/users").param("role", "owner").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isBadRequest());
    }

    @Test
    void moderationPassesActorAndValidates() throws Exception {
        send(admin, "/api/v1/admin/users/7/moderation",
                "{\"status\":\"suspended\",\"reason\":\" 욕설 \",\"suspendedUntil\":\"2026-12-10T09:00:00.000Z\"}")
                .andExpect(status().isNoContent());
        verify(moderationService).moderate(8L, 7L, "suspended", "욕설", Instant.parse("2026-12-10T09:00:00Z"));

        send(admin, "/api/v1/admin/users/7/moderation", "{\"status\":\"frozen\",\"reason\":\"x\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("status"));
        send(admin, "/api/v1/admin/users/7/moderation", "{\"status\":\"banned\",\"reason\":\"  \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("reason"));
    }

    @Test
    void historyHasModerationActionShape() throws Exception {
        given(moderationService.history(7L)).willReturn(List.of(
                new ModerationAction("3", "영구 정지", "도배", "2026-12-04T01:00:00Z")));

        mockMvc.perform(get("/api/v1/admin/users/7/moderation-history").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].action").value("영구 정지"))
                .andExpect(jsonPath("$[0].reason").value("도배"));
    }

    @Test
    void onlyMasterChangesRole() throws Exception {
        send(admin, "/api/v1/admin/users/7/role", "{\"role\":\"admin\"}").andExpect(status().isForbidden());
        verify(moderationService, never()).changeRole(anyLong(), anyLong(), anyString());

        send(master, "/api/v1/admin/users/7/role", "{\"role\":\"admin\"}").andExpect(status().isNoContent());
        verify(moderationService).changeRole(9L, 7L, "admin");

        send(master, "/api/v1/admin/users/7/role", "{\"role\":\"master\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("role"));
    }

    private ResultActions send(String bearer, String path, String json) throws Exception {
        return mockMvc.perform(patch(path).header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
