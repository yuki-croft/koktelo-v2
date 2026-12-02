package com.koktelo.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * 세션 쿠키 인증 + CSRF 쿠키(XSRF-TOKEN → X-XSRF-TOKEN) + 교차 출처 정책.
 * URL 단위의 거친 제어만 여기에 둔다. 세부 권한(본인 · 운영자)은 기능별 Policy에서 판단한다.
 */
@Configuration
@EnableWebSecurity
@EnableConfigurationProperties(CorsProperties.class)
public class SecurityConfig {

    private static final String[] PUBLIC_GET = {
        "/api/v1/health",
        "/api/v1/auth/csrf",
        "/api/v1/meta/**",
        "/api/v1/cocktails",
        "/api/v1/cocktails/**",
        "/api/v1/ingredients",
        "/api/v1/ingredients/**",
        "/api/v1/boards",
        "/api/v1/posts",
        "/api/v1/posts/**",
    };
    private static final String[] PUBLIC_POST = {
        "/api/v1/auth/signup",
        "/api/v1/auth/login",
        "/api/v1/auth/password-reset-requests",
        "/api/v1/auth/password-resets",
    };
    private static final List<String> CORS_METHODS = List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
    private static final List<String> CORS_HEADERS = List.of("Accept", "Content-Type", "X-XSRF-TOKEN", "X-Request-Id");
    private static final Duration CORS_MAX_AGE = Duration.ofHours(1);

    @Bean
    SecurityFilterChain apiSecurity(
            HttpSecurity http, ObjectMapper objectMapper, SecurityContextRepository securityContextRepository)
            throws Exception {
        ProblemDetailSecurityHandler problemHandler = new ProblemDetailSecurityHandler(objectMapper);
        http
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .csrf(csrf -> csrf
                        // 프론트가 쿠키 값을 읽어 그대로 헤더에 넣으므로 HttpOnly를 끄고, 원문 비교 처리기를 쓴다.
                        .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .cors(Customizer.withDefaults())
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint(problemHandler)
                        .accessDeniedHandler(problemHandler))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, PUBLIC_GET).permitAll()
                        .requestMatchers(HttpMethod.POST, PUBLIC_POST).permitAll()
                        // 브라우저가 자동으로 요청하는 아이콘은 인증 없이 404로 끝낸다.
                        .requestMatchers("/error", "/favicon.ico").permitAll()
                        .anyRequest().authenticated());
        return http.build();
    }

    /** 로그인 상태를 서버 세션(메모리)에 둔다(ADR-001). auth.security.SessionAuthenticator가 같은 저장소에 쓴다. */
    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    /** 허용 출처가 없으면 CORS 설정을 등록하지 않는다. 브라우저의 동일 출처 정책(SOP)이 교차 출처 응답을 막는다. */
    @Bean
    CorsConfigurationSource corsConfigurationSource(CorsProperties properties) {
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        if (properties.allowedOrigins().isEmpty()) {
            return source;
        }
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(properties.allowedOrigins());
        configuration.setAllowedMethods(CORS_METHODS);
        configuration.setAllowedHeaders(CORS_HEADERS);
        configuration.setExposedHeaders(List.of("X-Request-Id"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(CORS_MAX_AGE);
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }
}
