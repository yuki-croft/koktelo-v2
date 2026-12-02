package com.koktelo.common.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * 서블릿 필터: 요청마다 ID를 정해 MDC와 응답 헤더(X-Request-Id)에 넣고, 끝날 때 한 줄 로그를 남긴다.
 * 문자 인코딩 필터 바로 뒤, 보안 필터 앞에서 실행되므로 401 · 403 응답에도 요청 ID가 붙는다.
 * 쿼리 문자열은 검색어 등 사용자 입력이 들어 있어 로그에 남기지 않는다.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RequestTraceFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-Request-Id";
    public static final String MDC_KEY = "requestId";
    private static final Pattern ACCEPTED_ID = Pattern.compile("^[A-Za-z0-9-]{8,64}$");
    private static final Logger log = LoggerFactory.getLogger(RequestTraceFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String requestId = resolveRequestId(request.getHeader(HEADER));
        long startedAt = System.nanoTime();
        MDC.put(MDC_KEY, requestId);
        response.setHeader(HEADER, requestId);
        try {
            chain.doFilter(request, response);
            log.info("event=http.request method={} path={} status={} durationMs={}",
                    request.getMethod(), request.getRequestURI(), response.getStatus(), elapsedMs(startedAt));
        } catch (IOException | ServletException | RuntimeException exception) {
            // 응답 상태가 아직 정해지지 않았으므로 성공으로 기록하지 않고 컨테이너에 넘긴다.
            log.error("event=http.request_failed method={} path={} durationMs={} type={}",
                    request.getMethod(), request.getRequestURI(), elapsedMs(startedAt),
                    exception.getClass().getName());
            throw exception;
        } finally {
            MDC.remove(MDC_KEY);
        }
    }

    static String resolveRequestId(String incoming) {
        if (incoming != null && ACCEPTED_ID.matcher(incoming).matches()) {
            return incoming;
        }
        return UUID.randomUUID().toString();
    }

    private static long elapsedMs(long startedAt) {
        return (System.nanoTime() - startedAt) / 1_000_000;
    }
}
