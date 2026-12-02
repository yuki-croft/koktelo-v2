package com.koktelo.auth.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.common.security.SecurityConfig;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** 보안 경계: CSRF 쿠키 발급, 토큰 없는 쓰기 거부, 비로그인 401, 기본 CORS 차단. 모두 JSON이어야 한다. */
@WebMvcTest(CsrfController.class)
@Import(SecurityConfig.class)
class SecurityWebTest {

    private static final String CSRF_COOKIE = "XSRF-TOKEN";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void csrfEndpointIssuesCookieReadableByScript() throws Exception {
        mockMvc.perform(get("/api/v1/auth/csrf"))
                .andExpect(status().isNoContent())
                .andExpect(cookie().exists(CSRF_COOKIE))
                .andExpect(cookie().httpOnly(CSRF_COOKIE, false));
    }

    @Test
    void writeWithoutCsrfTokenIsRejectedAsJson() throws Exception {
        mockMvc.perform(post("/api/v1/posts").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
    }

    @Test
    void cookieValueCopiedToHeaderPassesCsrfThenRequiresLogin() throws Exception {
        Cookie token = mockMvc.perform(get("/api/v1/auth/csrf")).andReturn().getResponse().getCookie(CSRF_COOKIE);
        assertThat(token).isNotNull();

        // 프론트 client.ts와 같은 방식: 쿠키 원문을 그대로 X-XSRF-TOKEN에 넣는다.
        mockMvc.perform(post("/api/v1/posts")
                        .cookie(token)
                        .header("X-XSRF-TOKEN", token.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void protectedReadIs401JsonNotRedirect() throws Exception {
        mockMvc.perform(get("/api/v1/me/posts"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().doesNotExist(HttpHeaders.LOCATION))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void crossOriginIsNotAllowedByDefault() throws Exception {
        mockMvc.perform(options("/api/v1/cocktails")
                        .header(HttpHeaders.ORIGIN, "http://localhost:3100")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }
}
