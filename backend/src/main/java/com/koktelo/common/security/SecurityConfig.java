package com.koktelo.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.auth.security.AuthBearerTokenResolver;
import com.koktelo.auth.security.UserJwtAuthenticationConverter;
import jakarta.servlet.DispatcherType;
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
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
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
        "/api/v1/posts",
        "/api/v1/posts/**",
        // 업로드 이미지: 공개 글이 쓰는 것만 서비스가 내보낸다(1-Pager 015). img 태그는 Bearer를 못 보낸다.
        "/api/v1/media/**",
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

    @Bean
    SecurityFilterChain apiSecurity(
            HttpSecurity http, ObjectMapper objectMapper, UserJwtAuthenticationConverter jwtConverter)
            throws Exception {
        ProblemDetailSecurityHandler problemHandler = new ProblemDetailSecurityHandler(objectMapper);
        http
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
