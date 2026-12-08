package com.koktelo.auth.web;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.domain.UserStatus;
import com.koktelo.user.dto.MeResponse;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.ProfileService;
import com.koktelo.user.web.MeController;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/**
 * JWT 보안 경계(ADR-002). 토큰 없음 · 위조 · 만료 · 다른 발급자 · 정지 계정은 모두 401 JSON,
 * 유효한 토큰만 통과하며, 서버 세션 쿠키를 만들지 않고, 기본 CORS는 막힌다.
 */
@WebMvcTest(MeController.class)
@WebSecurityTestSupport
class SecurityWebTest {

    private static final String PROFILE_JSON = """
            {"nickname":"바텐더"}""";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @Autowired
    private JwtEncoder jwtEncoder;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private ProfileService profileService;

    @Test
    void apiResponsesCarrySecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/v1/me/posts"))
                .andExpect(header().string("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().string("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void protectedReadWithoutTokenIs401JsonNotRedirect() throws Exception {
        mockMvc.perform(get("/api/v1/me/posts"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().doesNotExist(HttpHeaders.LOCATION))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void writeWithoutTokenIs401NotCsrfError() throws Exception {
        mockMvc.perform(post("/api/v1/posts").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void validTokenPassesAndCreatesNoSession() throws Exception {
        givenUser(UserStatus.ACTIVE);
        given(profileService.changeNickname(anyLong(), anyString()))
                .willReturn(new MeResponse("7", "바텐더", "a@b.com", "member", "2026-12-04T00:00:00Z", false));

        mockMvc.perform(patch("/api/v1/me/profile").header(HttpHeaders.AUTHORIZATION, bearer(accessTokenIssuer.issue(7L, 0)))
                        .contentType(MediaType.APPLICATION_JSON).content(PROFILE_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("바텐더"))
                .andExpect(header().doesNotExist(HttpHeaders.SET_COOKIE));
    }

    @Test
    void tamperedTokenIs401() throws Exception {
        givenUser(UserStatus.ACTIVE);
        String token = accessTokenIssuer.issue(7L, 0);
        String tampered = token.substring(0, token.length() - 2) + (token.endsWith("AA") ? "BB" : "AA");

        expect401(tampered);
        expect401("not-a-jwt");
    }

    @Test
    void expiredTokenIs401() throws Exception {
        givenUser(UserStatus.ACTIVE);
        Instant past = Instant.now().minusSeconds(3600);
        expect401(encode("koktelo", past, past.plusSeconds(60)));
    }

    @Test
    void tokenFromOtherIssuerIs401() throws Exception {
        givenUser(UserStatus.ACTIVE);
        Instant now = Instant.now();
        expect401(encode("someone-else", now, now.plusSeconds(600)));
    }

    @Test
    void suspendedUserTokenIs401SoRefreshIsTried() throws Exception {
        givenUser(UserStatus.BANNED);
        expect401(accessTokenIssuer.issue(7L, 0));
    }

    @Test
    void crossOriginIsNotAllowedByDefault() throws Exception {
        mockMvc.perform(options("/api/v1/cocktails")
                        .header(HttpHeaders.ORIGIN, "http://localhost:3100")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    private void expect401(String token) throws Exception {
        mockMvc.perform(patch("/api/v1/me/profile").header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(PROFILE_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    private void givenUser(UserStatus status) {
        User user = User.register("a@b.com", "{bcrypt}x", "칵테일러", UserRole.MEMBER, Instant.now());
        ReflectionTestUtils.setField(user, "id", 7L);
        ReflectionTestUtils.setField(user, "status", status);
        given(userRepository.findById(7L)).willReturn(Optional.of(user));
    }

    private String encode(String issuer, Instant issuedAt, Instant expiresAt) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer).subject("7").issuedAt(issuedAt).expiresAt(expiresAt).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
