package com.koktelo.common.ratelimit;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 요청한 클라이언트의 IP. X-Forwarded-For는 앞단 프록시(Vercel)가 다시 써 주는 환경에서만 믿는다(설정으로 켬).
 * 로컬처럼 프록시가 없을 때 켜면 누구나 헤더를 꾸며 한도를 우회할 수 있다.
 */
@Component
public class ClientAddress {

    private final boolean trustForwardedFor;

    public ClientAddress(@Value("${koktelo.security.trust-forwarded-for:false}") boolean trustForwardedFor) {
        this.trustForwardedFor = trustForwardedFor;
    }

    public String of(HttpServletRequest request) {
        if (trustForwardedFor) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
        }
        return request.getRemoteAddr();
    }
}
