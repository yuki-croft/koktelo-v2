package com.koktelo.common.ratelimit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.error.ProblemDetails;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * 요청 한도 필터(1-Pager 021). 보안 체인에서 JWT 인증 바로 뒤에 둔다 — 로그인한 요청은 사용자 ID로,
 * 아니면 IP로 센다. 빈으로 등록하지 않는다(서블릿 체인에 두 번 걸리지 않게 SecurityConfig가 직접 만든다).
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private final RateLimiter limiter;
    private final ClientAddress clientAddress;
    private final ObjectMapper objectMapper;

    public RateLimitFilter(RateLimiter limiter, ClientAddress clientAddress, ObjectMapper objectMapper) {
        this.limiter = limiter;
        this.clientAddress = clientAddress;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        Optional<Long> retryAfter = limiter.check(request.getMethod(), path, identity(request));
        if (retryAfter.isEmpty()) {
            chain.doFilter(request, response);
            return;
        }
        ErrorCode code = ErrorCode.RATE_LIMITED;
        response.setStatus(code.status().value());
        response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfter.get()));
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        ProblemDetail problem = ProblemDetails.of(code);
        problem.setProperty("retryAfterSeconds", retryAfter.get());
        objectMapper.writeValue(response.getOutputStream(), problem);
    }

    private String identity(HttpServletRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user) {
            return "user:" + user.getId();
        }
        return "ip:" + clientAddress.of(request);
    }
}
