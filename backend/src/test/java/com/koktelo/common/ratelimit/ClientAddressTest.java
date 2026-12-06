package com.koktelo.common.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

/** X-Forwarded-For는 설정으로 켰을 때만 믿는다. */
class ClientAddressTest {

    private static MockHttpServletRequest request() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.9");
        request.addHeader("X-Forwarded-For", "203.0.113.7, 10.0.0.1");
        return request;
    }

    @Test
    void ignoresForwardedHeaderByDefault() {
        assertThat(new ClientAddress(false).of(request())).isEqualTo("10.0.0.9");
    }

    @Test
    void usesFirstForwardedAddressWhenTrusted() {
        assertThat(new ClientAddress(true).of(request())).isEqualTo("203.0.113.7");
    }

    @Test
    void fallsBackToRemoteAddressWithoutHeader() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.9");
        assertThat(new ClientAddress(true).of(request)).isEqualTo("10.0.0.9");
    }
}
