package com.koktelo.auth.web;

import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET /auth/csrf: XSRF-TOKEN 쿠키를 발급 · 갱신한다(비로그인 허용).
 * Spring Security는 토큰을 실제로 읽을 때 쿠키를 쓰므로(지연 로딩) getToken()을 호출한다.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class CsrfController {

    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(CsrfToken token) {
        token.getToken();
        return ResponseEntity.noContent().build();
    }
}
