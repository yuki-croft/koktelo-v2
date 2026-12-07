package com.koktelo.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/**
 * 실제 PostgreSQL(V3 · V4)에서 가입 · 로그인 · Bearer me · 갱신 회전 · 로그아웃 · 유일 제약을 확인한다. TIMESTAMPTZ 매핑과 제약 이름도 함께 검증된다.
 * KOKTELO_IT_DB_URL이 있을 때만 실행한다. 테스트 전용 DB를 넣는다(실행할 때마다 계정이 하나 생긴다).
 */
@SpringBootTest
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class AuthDatabaseIT {

    private static final String ORIGIN = "http://127.0.0.1:3200";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void signupLoginRefreshLogoutAndUniqueness() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String email = "it-" + suffix + "@example.com";
        String nickname = "it_" + suffix;
        String signup = "{\"email\":\"" + email.toUpperCase() + "\",\"nickname\":\"" + nickname
                + "\",\"password\":\"secret123\",\"termsAgreed\":true}";

        mockMvc.perform(post("/api/v1/auth/signup").header(HttpHeaders.ORIGIN, ORIGIN)
                        .contentType(MediaType.APPLICATION_JSON).content(signup))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.role").value("member"));

        mockMvc.perform(post("/api/v1/auth/signup").header(HttpHeaders.ORIGIN, ORIGIN)
                        .contentType(MediaType.APPLICATION_JSON).content(signup))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));

        var login = mockMvc.perform(post("/api/v1/auth/login").header(HttpHeaders.ORIGIN, ORIGIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String accessToken = objectMapper.readTree(login.getResponse().getContentAsString()).get("accessToken").asText();
        Cookie refresh = login.getResponse().getCookie("koktelo_refresh");

        mockMvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value(nickname))
                .andExpect(jsonPath("$.joinedAt").exists());

        Cookie rotated = mockMvc.perform(post("/api/v1/auth/refresh").header(HttpHeaders.ORIGIN, ORIGIN).cookie(refresh))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("koktelo_refresh");

        mockMvc.perform(post("/api/v1/auth/logout").header(HttpHeaders.ORIGIN, ORIGIN).cookie(rotated))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/v1/auth/refresh").header(HttpHeaders.ORIGIN, ORIGIN).cookie(rotated))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));
    }
}
