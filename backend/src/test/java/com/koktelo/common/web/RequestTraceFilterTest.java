package com.koktelo.common.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class RequestTraceFilterTest {

    @Test
    void keepsWellFormedIncomingId() {
        assertThat(RequestTraceFilter.resolveRequestId("abc-12345678")).isEqualTo("abc-12345678");
    }

    @Test
    void replacesMissingOrUnsafeId() {
        assertThat(RequestTraceFilter.resolveRequestId(null)).hasSize(36);
        // 로그 주입을 막기 위해 줄바꿈 · 특수문자가 든 값은 받지 않는다.
        assertThat(RequestTraceFilter.resolveRequestId("bad\nid value")).isNotEqualTo("bad\nid value").hasSize(36);
    }
}
