package com.koktelo.auth.security;

import com.koktelo.user.domain.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.time.Clock;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

/**
 * JSON 로그인 · 로그아웃을 세션에 반영한다(폼 로그인 필터를 쓰지 않으므로 직접 처리).
 * 로그인할 때 기존 세션이 있으면 세션 ID를 바꿔 세션 고정 공격을 막는다.
 */
@Component
public class SessionAuthenticator {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final Clock clock;

    public SessionAuthenticator(
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            Clock clock) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.clock = clock;
    }

    /** 이메일 · 비밀번호를 확인하고 세션을 만든다. 실패하면 BadCredentials · AccountStatus 예외가 난다. */
    public AuthenticatedUser login(
            String email, String password, HttpServletRequest request, HttpServletResponse response) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(email, password));
        store(authentication, request, response);
        return (AuthenticatedUser) authentication.getPrincipal();
    }

    /** 방금 가입한 사용자처럼 이미 확인된 사용자로 세션을 만든다. */
    public void loginAs(User user, HttpServletRequest request, HttpServletResponse response) {
        AuthenticatedUser principal = AuthenticatedUser.from(user, clock.instant());
        principal.eraseCredentials();
        store(UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()),
                request, response);
    }

    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    private void store(Authentication authentication, HttpServletRequest request, HttpServletResponse response) {
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
    }
}
