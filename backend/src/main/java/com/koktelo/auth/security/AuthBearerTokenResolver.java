package com.koktelo.auth.security;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Set;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;

/**
 * Authorization 헤더에서만 Bearer 토큰을 읽는다(쿼리 · 폼 파라미터는 읽지 않음).
 * 가입 · 로그인 · 갱신 · 로그아웃 · 재설정은 헤더를 무시한다. 만료된 토큰이 함께 와도
 * 이 요청들이 401로 막히면 안 되기 때문이다(계약 logout: 액세스 JWT 만료 시에도 204).
 */
public class AuthBearerTokenResolver implements BearerTokenResolver {

    private static final Set<String> IGNORED_PATHS = Set.of(
            "/api/v1/auth/signup",
            "/api/v1/auth/login",
            "/api/v1/auth/refresh",
            "/api/v1/auth/logout",
            "/api/v1/auth/password-reset-requests",
            "/api/v1/auth/password-resets");

    private final DefaultBearerTokenResolver delegate = new DefaultBearerTokenResolver();

    @Override
    public String resolve(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        return IGNORED_PATHS.contains(path) ? null : delegate.resolve(request);
    }
}
