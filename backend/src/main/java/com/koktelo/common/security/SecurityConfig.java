package com.koktelo.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.auth.security.AuthBearerTokenResolver;
import com.koktelo.auth.security.UserJwtAuthenticationConverter;
import com.koktelo.common.ratelimit.ClientAddress;
import com.koktelo.common.ratelimit.RateLimitFilter;
import com.koktelo.common.ratelimit.RateLimiter;
import jakarta.servlet.DispatcherType;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * JWT Bearer 인증(ADR-002) + 교차 출처 정책. 서버 세션을 만들지 않는다(STATELESS).
 * CSRF는 끈다: Bearer 헤더는 브라우저가 자동으로 붙이지 않고, 쿠키를 쓰는 네 인증 요청은
 * SameSite=Strict 쿠키 + Origin 검사(auth.web.AuthOriginGuard)로 막는다.
 * URL 단위의 거친 제어만 여기에 둔다. 세부 권한(본인 · 운영자)은 기능별 Policy에서 판단한다.
 */
@Configuration
@EnableWebSecurity
@EnableConfigurationProperties(CorsProperties.class)
public class SecurityConfig {

    private static final String[] PUBLIC_GET = {
        "/api/v1/health",
        "/api/v1/meta/**",
        "/api/v1/cocktails",
        "/api/v1/cocktails/**",
        "/api/v1/ingredients",
        "/api/v1/ingredients/**",
        "/api/v1/boards",
        // 사진 원본(GridFS). 숨김 · 삭제 글의 사진은 서비스에서 404 (1-Pager 020)
        "/api/v1/media/*",
        "/api/v1/posts",
        "/api/v1/posts/**",
        // Vercel Cron의 2차 욕설 점검 호출. JWT 대신 CRON_SECRET을 컨트롤러가 검사한다(1-Pager 022)
        "/api/v1/internal/jobs/board-review",
    };
    private static final String[] PUBLIC_POST = {
        "/api/v1/auth/signup",
        "/api/v1/auth/login",
        "/api/v1/auth/refresh",
        "/api/v1/auth/logout",
        "/api/v1/auth/password-reset-requests",
        "/api/v1/auth/password-resets",
    };
    private static final List<String> CORS_METHODS = List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
    private static final List<String> CORS_HEADERS = List.of("Accept", "Authorization", "Content-Type", "X-Request-Id");
    private static final Duration CORS_MAX_AGE = Duration.ofHours(1);
    static final String API_CSP = "default-src 'none'; frame-ancestors 'none'";
    static final String PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=(), payment=()";

    @Bean
    SecurityFilterChain apiSecurity(
            HttpSecurity http, ObjectMapper objectMapper, UserJwtAuthenticationConverter jwtConverter,
            ObjectProvider<RateLimiter> rateLimiter, ObjectProvider<ClientAddress> clientAddress)
            throws Exception {
        ProblemDetailSecurityHandler problemHandler = new ProblemDetailSecurityHandler(objectMapper);
        // 요청 한도(1-Pager 021): JWT 인증 뒤에 두어 로그인 사용자는 ID로 센다. 웹 슬라이스 테스트에는 빈이 없어 건너뛴다.
        RateLimiter limiter = rateLimiter.getIfAvailable();
        ClientAddress address = clientAddress.getIfAvailable();
        if (limiter != null && address != null) {
            http.addFilterAfter(new RateLimitFilter(limiter, address, objectMapper), BearerTokenAuthenticationFilter.class);
        }
        http
                // API는 JSON · 사진만 내보낸다: 문서로 열리거나 프레임에 실릴 일이 없다(1-Pager 021 §3)
                .headers(headers -> headers
                        .contentSecurityPolicy(csp -> csp.policyDirectives(API_CSP))
                        .referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .addHeaderWriter(new StaticHeadersWriter("Permissions-Policy", PERMISSIONS_POLICY)))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .oauth2ResourceServer(resource -> resource
                        .bearerTokenResolver(new AuthBearerTokenResolver())
                        .authenticationEntryPoint(problemHandler)
                        .accessDeniedHandler(problemHandler)
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter)))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint(problemHandler)
                        .accessDeniedHandler(problemHandler))
                .authorizeHttpRequests(auth -> auth
                        // 스트리밍(SSE) 응답이 끝날 때의 비동기 재진입: 처음 요청에서 이미 인증 · 권한을 통과했다.
                        .dispatcherTypeMatchers(DispatcherType.ASYNC).permitAll()
                        .requestMatchers(HttpMethod.GET, PUBLIC_GET).permitAll()
                        .requestMatchers(HttpMethod.POST, PUBLIC_POST).permitAll()
                        // 브라우저가 자동으로 요청하는 아이콘은 인증 없이 404로 끝낸다.
                        .requestMatchers("/error", "/favicon.ico").permitAll()
                        // 관리자 경로(1-Pager 010 A1): 권한 부여 · 회수는 마스터만, 나머지는 관리자 · 마스터.
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/admin/users/*/role").hasRole("MASTER")
                        .requestMatchers("/api/v1/admin/**").hasAnyRole("ADMIN", "MASTER")
                        .anyRequest().authenticated());
        return http.build();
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
