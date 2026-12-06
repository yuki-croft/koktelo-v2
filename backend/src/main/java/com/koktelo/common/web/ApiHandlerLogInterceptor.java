package com.koktelo.common.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

/**
 * MVC 인터셉터(스프링 빈): DispatcherServlet이 핸들러를 고른 뒤, 컨트롤러 앞뒤에서 실행된다.
 * - preHandle: 컨트롤러 실행 전. 시작 시각을 요청 속성에 둔다.
 * - afterCompletion: 응답이 끝난 뒤. 처리한 컨트롤러 · 경로 패턴 · 상태 · 소요 시간을 남기고,
 *   예외 발생을 처리한다 — @RestControllerAdvice까지 처리하지 못하고 올라온 예외는 ERROR,
 *   advice가 5xx로 바꾼 예외는 WARN으로 남긴다(예외 내용 · 스택은 남기지 않고 종류만).
 * CORS 프리플라이트처럼 필터 단계에서 끝난 요청에는 이 로그가 없다.
 */
@Component
public class ApiHandlerLogInterceptor implements HandlerInterceptor {

    private static final String STARTED_AT = ApiHandlerLogInterceptor.class.getName() + ".startedAt";
    static final int SERVER_ERROR = 500;
    private static final Logger log = LoggerFactory.getLogger(ApiHandlerLogInterceptor.class);

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        request.setAttribute(STARTED_AT, System.nanoTime());
        return true;
    }

    @Override
    public void afterCompletion(
            HttpServletRequest request, HttpServletResponse response, Object handler, Exception exception) {
        Object startedAt = request.getAttribute(STARTED_AT);
        long durationMs = startedAt instanceof Long started ? (System.nanoTime() - started) / 1_000_000 : -1;
        Object pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        int status = response.getStatus();
        if (exception != null) {
            // advice가 처리하지 못한 예외: 컨테이너 오류 처리로 넘어간다
            log.error("event=mvc.failed handler={} pattern={} status={} durationMs={} type={}",
                    handlerName(handler), pattern, status, durationMs, exception.getClass().getName());
        } else if (status >= SERVER_ERROR) {
            // advice가 ProblemDetail(5xx)로 바꾼 예외: exception은 null이고 상태로만 보인다
            log.warn("event=mvc.server_error handler={} pattern={} status={} durationMs={}",
                    handlerName(handler), pattern, status, durationMs);
        } else {
            log.info("event=mvc.handled handler={} pattern={} status={} durationMs={}",
                    handlerName(handler), pattern, status, durationMs);
        }
    }

    private static String handlerName(Object handler) {
        if (handler instanceof HandlerMethod method) {
            return method.getBeanType().getSimpleName() + "#" + method.getMethod().getName();
        }
        return handler.getClass().getSimpleName();
    }
}
