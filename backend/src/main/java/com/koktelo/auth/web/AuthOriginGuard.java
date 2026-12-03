package com.koktelo.auth.web;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;

/**
 * 계약 auth_origin: 갱신 쿠키가 실리는 네 POST의 Origin을 허용 목록과 대조한다.
 * Origin이 없거나 목록에 없으면 403 ORIGIN_NOT_ALLOWED. 브라우저는 POST에 Origin을 항상 붙인다.
 */
@Component
public class AuthOriginGuard {

    private static final Logger log = LoggerFactory.getLogger(AuthOriginGuard.class);
    private final Set<String> allowedOrigins;

    public AuthOriginGuard(AuthWebProperties properties) {
        this.allowedOrigins = properties.effectiveOrigins();
        log.info("event=auth.origin.configured count={}", allowedOrigins.size());
    }

    public void check(HttpServletRequest request) {
        String origin = request.getHeader(HttpHeaders.ORIGIN);
        if (origin == null || !allowedOrigins.contains(origin)) {
            log.info("event=auth.origin.rejected path={} originPresent={}", request.getRequestURI(), origin != null);
            throw new ApiException(ErrorCode.ORIGIN_NOT_ALLOWED);
        }
    }
}
