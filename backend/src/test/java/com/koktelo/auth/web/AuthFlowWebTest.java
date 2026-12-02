package com.koktelo.auth.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.security.AuthenticationConfig;
import com.koktelo.auth.security.KokteloUserDetailsService;
import com.koktelo.auth.security.SessionAuthenticator;
import com.koktelo.auth.service.AuthService;
import com.koktelo.auth.service.PasswordResetService;
import com.koktelo.common.config.ClockConfig;
import com.koktelo.common.security.SecurityConfig;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserStatus;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.ProfileService;
import com.koktelo.user.web.MeController;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * 세션 인증 흐름을 실제 보안 설정 · BCrypt · 서비스로 끝까지 확인한다. DB만 메모리 대역으로 바꾼다.
 * 가입 → 세션으로 /auth/me → 로그아웃 → 401, 로그인 실패 · 정지 계정 · 세션 ID 교체 · 중복 · 검증 오류.
 */
@WebMvcTest({AuthController.class, MeController.class})
@Import({SecurityConfig.class, AuthenticationConfig.class, KokteloUserDetailsService.class,
    SessionAuthenticator.class, AuthService.class, ProfileService.class, ClockConfig.class})
class AuthFlowWebTest {

    private static final String SIGNUP_JSON = """
            {"email":" Bar@Example.com ","nickname":"칵테일러","password":"secret123"}""";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private PasswordResetService passwordResetService;

    private final Map<Long, User> users = new HashMap<>();
    private final AtomicLong ids = new AtomicLong();

    @BeforeEach
    void inMemoryUsers() {
        given(userRepository.saveAndFlush(any(User.class))).willAnswer(invocation -> {
            User user = invocation.getArgument(0);
            if (user.getId() == null) {
                ReflectionTestUtils.setField(user, "id", ids.incrementAndGet());
            }
            users.put(user.getId(), user);
            return user;
        });
        given(userRepository.findById(anyLong()))
                .willAnswer(invocation -> Optional.ofNullable(users.get(invocation.<Long>getArgument(0))));
        given(userRepository.findByEmail(anyString())).willAnswer(invocation -> users.values().stream()
                .filter(user -> user.getEmail().equals(invocation.getArgument(0))).findFirst());
        given(userRepository.existsByEmail(anyString())).willAnswer(invocation -> users.values().stream()
                .anyMatch(user -> user.getEmail().equals(invocation.getArgument(0))));
        given(userRepository.existsByNicknameIgnoreCase(anyString())).willAnswer(invocation -> users.values()
                .stream().anyMatch(user -> user.getNickname().equalsIgnoreCase(invocation.getArgument(0))));
        given(userRepository.existsByNicknameIgnoreCaseAndIdNot(anyString(), anyLong())).willAnswer(invocation ->
                users.values().stream().anyMatch(user -> !user.getId().equals(invocation.getArgument(1))
                        && user.getNickname().equalsIgnoreCase(invocation.getArgument(0))));
    }

    @Test
    void signupLogsInAndMeUsesSessionUntilLogout() throws Exception {
        ResultActions signup = postJson("/api/v1/auth/signup", SIGNUP_JSON, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("1"))
                .andExpect(jsonPath("$.email").value("bar@example.com"))
                .andExpect(jsonPath("$.nickname").value("칵테일러"))
                .andExpect(jsonPath("$.role").value("member"))
                .andExpect(jsonPath("$.joinedAt").exists());
        MockHttpSession session = (MockHttpSession) signup.andReturn().getRequest().getSession(false);
        assertThat(session).isNotNull();
        assertThat(users.get(1L).getPasswordHash()).startsWith("{bcrypt}");

        mockMvc.perform(get("/api/v1/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("bar@example.com"));

        mockMvc.perform(post("/api/v1/auth/logout").session(session).with(csrf()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/auth/me").session(session))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void loginReplacesExistingSessionId() throws Exception {
        postJson("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());
        MockHttpSession existing = new MockHttpSession();
        String before = existing.getId();

        postJson("/api/v1/auth/login", """
                {"email":"BAR@example.com","password":"secret123"}""", existing)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("칵테일러"));

        assertThat(existing.getId()).isNotEqualTo(before);
    }

    @Test
    void wrongPasswordAndUnknownEmailLookTheSame() throws Exception {
        postJson("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());

        postJson("/api/v1/auth/login", """
                {"email":"bar@example.com","password":"wrong-pass"}""", null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        postJson("/api/v1/auth/login", """
                {"email":"nobody@example.com","password":"secret123"}""", null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void suspendedAccountCannotLogin() throws Exception {
        postJson("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());
        ReflectionTestUtils.setField(users.get(1L), "status", UserStatus.SUSPENDED);
        ReflectionTestUtils.setField(users.get(1L), "suspendedUntil", Instant.parse("2999-01-01T00:00:00Z"));

        postJson("/api/v1/auth/login", """
                {"email":"bar@example.com","password":"secret123"}""", null)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_SUSPENDED"));
    }

    @Test
    void duplicateEmailIgnoringCaseIs409() throws Exception {
        postJson("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());

        postJson("/api/v1/auth/signup", """
                {"email":"BAR@EXAMPLE.COM","nickname":"다른사람","password":"secret123"}""", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
    }

    @Test
    void shortPasswordAndBadNicknameAreFieldErrors() throws Exception {
        postJson("/api/v1/auth/signup", """
                {"email":"a@b.com","nickname":"칵 테일","password":"short"}""", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[?(@.field=='password')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field=='nickname')]").exists());
    }

    @Test
    void signupWithoutCsrfTokenIsRejected() throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON).content(SIGNUP_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
    }

    @Test
    void profileUpdateNeedsLoginAndChangesNickname() throws Exception {
        String body = """
                {"nickname":"바텐더"}""";
        mockMvc.perform(patch("/api/v1/me/profile").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());

        MockHttpSession session = (MockHttpSession) postJson("/api/v1/auth/signup", SIGNUP_JSON, null)
                .andReturn().getRequest().getSession(false);
        mockMvc.perform(patch("/api/v1/me/profile").session(session).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("바텐더"));
    }

    private ResultActions postJson(String path, String json, MockHttpSession session) throws Exception {
        var request = post(path).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json);
        if (session != null) {
            request.session(session);
        }
        return mockMvc.perform(request);
    }
}
