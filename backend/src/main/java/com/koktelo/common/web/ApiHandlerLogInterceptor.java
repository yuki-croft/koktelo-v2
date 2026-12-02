package com.koktelo.common.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

/**
 * MVC 인터셉터: DispatcherServlet이 핸들러를 고른 뒤 실행된다.
 * 어떤 컨트롤러 메서드가 어떤 경로 패턴으로 처리했는지와 소요 시간을 남긴다.
 * CORS 프리플라이트처럼 필터 단계에서 끝난 요청에는 이 로그가 없다.
 */
public class ApiHandlerLogInterceptor implements HandlerInterceptor {

    private static final String STARTED_AT = ApiHandlerLogInterceptor.class.getName() + ".startedAt";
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
        // @RestControllerAdvice가 처리한 예외는 exception이 null일 수 있으므로 응답 상태도 함께 남긴다.
        log.info("event=mvc.handled handler={} pattern={} status={} durationMs={}",
                handlerName(handler),
                request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE),
                response.getStatus(),
                durationMs);
    }

    private static String handlerName(Object handler) {
        if (handler instanceof HandlerMethod method) {
            return method.getBeanType().getSimpleName() + "#" + method.getMethod().getName();
        }
        return handler.getClass().getSimpleName();
    }
}
