package com.koktelo.auth.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.auth.domain.RefreshToken;
import com.koktelo.auth.repository.RefreshTokenRepository;
import com.koktelo.auth.captcha.CaptchaGuard;
import com.koktelo.auth.security.AuthenticationConfig;
import com.koktelo.auth.security.KokteloUserDetailsService;
import com.koktelo.auth.service.AuthService;
import com.koktelo.auth.service.AuthTokenService;
import com.koktelo.auth.service.LoginService;
import com.koktelo.auth.service.RefreshTokenService;
import com.koktelo.support.MutableClock;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.ProfileService;
import com.koktelo.user.web.MeController;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/**
 * 인증 흐름 테스트 공통: 실제 보안 설정 · BCrypt · JWT · 서비스를 쓰고 DB(사용자 · 갱신 토큰)만 메모리 대역으로 바꾼다.
 * 시계는 MutableClock이라 토큰 만료와 재사용 허용 시간을 앞으로 감아서 확인할 수 있다.
 */
@WebMvcTest({AuthController.class, MeController.class})
@WebSecurityTestSupport
@Import({AuthenticationConfig.class, KokteloUserDetailsService.class, AuthService.class, LoginService.class,
    AuthTokenService.class, RefreshTokenService.class, ProfileService.class, AuthWeb.class, AuthOriginGuard.class,
    RefreshCookies.class, AuthWebTestBase.TestClock.class})
abstract class AuthWebTestBase {

    static final String ORIGIN = "http://127.0.0.1:3200";
    static final String SIGNUP_JSON = """
            {"email":" Bar@Example.com ","nickname":"칵테일러","password":"secret123","termsAgreed":true}""";
    static final String LOGIN_JSON = """
            {"email":"BAR@example.com","password":"secret123"}""";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    MutableClock clock;

    @Autowired
    ObjectMapper objectMapper;

    @MockitoBean
    UserRepository userRepository;

    @MockitoBean
    RefreshTokenRepository refreshTokenRepository;

    /** 캡챠는 기본으로 통과(아무것도 안 함). 캡챠 동작은 CaptchaGuardTest · CaptchaWebTest가 본다(1-Pager 025). */
    @MockitoBean
    CaptchaGuard captchaGuard;

    final Map<Long, User> users = new HashMap<>();
    final List<RefreshToken> refreshTokens = new ArrayList<>();
    private final AtomicLong ids = new AtomicLong();

    @TestConfiguration
    static class TestClock {
        @Bean
        @Primary
        MutableClock mutableClock() {
            return new MutableClock(Instant.now());
        }
    }

    @BeforeEach
    void inMemoryDatabase() {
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
        inMemoryRefreshTokens();
    }

    private void inMemoryRefreshTokens() {
        given(refreshTokenRepository.save(any(RefreshToken.class))).willAnswer(invocation -> {
            refreshTokens.add(invocation.getArgument(0));
            return invocation.getArgument(0);
        });
        given(refreshTokenRepository.findByTokenHash(anyString())).willAnswer(invocation -> refreshTokens.stream()
                .filter(token -> token.getTokenHash().equals(invocation.getArgument(0))).findFirst());
        given(refreshTokenRepository.revokeFamily(any(UUID.class), any(Instant.class))).willAnswer(invocation -> {
            UUID family = invocation.getArgument(0);
            refreshTokens.stream().filter(token -> token.getFamilyId().equals(family) && token.getRevokedAt() == null)
                    .forEach(token -> ReflectionTestUtils.setField(token, "revokedAt", invocation.getArgument(1)));
            return 1;
        });
    }

    ResultActions postAuth(String path, String json, Cookie refreshCookie) throws Exception {
        var request = post(path).header(HttpHeaders.ORIGIN, ORIGIN);
        if (json != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        if (refreshCookie != null) {
            request.cookie(refreshCookie);
        }
        return mockMvc.perform(request);
    }

    static Cookie refreshCookie(MvcResult result) {
        return result.getResponse().getCookie(RefreshCookies.NAME);
    }

    String accessToken(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }

    static String bearer(String token) {
        return "Bearer " + token;
    }
}
