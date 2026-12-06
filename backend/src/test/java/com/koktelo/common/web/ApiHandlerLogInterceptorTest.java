package com.koktelo.common.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.servlet.HandlerMapping;

/** 인터셉터: 컨트롤러를 막지 않고, 정상 · advice가 처리한 5xx · 처리 못 한 예외 모두 로그만 남기고 끝난다. */
class ApiHandlerLogInterceptorTest {

    private final ApiHandlerLogInterceptor interceptor = new ApiHandlerLogInterceptor();

    private MockHttpServletRequest request() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/cocktails");
        request.setAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE, "/api/v1/cocktails");
        return request;
    }

    @Test
    void preHandleLetsControllerRun() {
        assertThat(interceptor.preHandle(request(), new MockHttpServletResponse(), new Object())).isTrue();
    }

    @Test
    void afterCompletionHandlesSuccessServerErrorAndException() {
        MockHttpServletRequest request = request();
        MockHttpServletResponse response = new MockHttpServletResponse();
        interceptor.preHandle(request, response, new Object());

        assertThatCode(() -> interceptor.afterCompletion(request, response, new Object(), null))
                .doesNotThrowAnyException();
        response.setStatus(503);
        assertThatCode(() -> interceptor.afterCompletion(request, response, new Object(), null))
                .doesNotThrowAnyException();
        assertThatCode(() -> interceptor.afterCompletion(request, response, new Object(),
                new IllegalStateException("x"))).doesNotThrowAnyException();
    }

    @Test
    void afterCompletionWithoutStartTimeStillLogs() {
        assertThatCode(() -> interceptor.afterCompletion(new MockHttpServletRequest(), new MockHttpServletResponse(),
                new Object(), null)).doesNotThrowAnyException();
    }
}
