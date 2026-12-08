package com.koktelo.auth.captcha;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.auth.captcha.TurnstileVerifier.VerifyResult;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** 비밀 키가 없으면 검증을 건너뛰고(꺼짐), 켜져 있으면 빈 · 너무 긴 토큰은 요청 없이 실패. */
class TurnstileVerifierTest {

    @Test
    void disabledPassesWithoutRequest() {
        assertThat(new TurnstileVerifier(new CaptchaProperties("", "", 0, 0), new ObjectMapper()).verify(null, null))
                .isEqualTo(VerifyResult.PASSED);
    }

    @Test
    void blankOrHugeTokenFailsWithoutRequest() {
        TurnstileVerifier verifier = new TurnstileVerifier(new CaptchaProperties("s", "k", 3, 15), new ObjectMapper());
        assertThat(verifier.verify(" ", "1.1.1.1")).isEqualTo(VerifyResult.REJECTED);
        assertThat(verifier.verify("x".repeat(TurnstileVerifier.TOKEN_MAX + 1), "1.1.1.1"))
                .isEqualTo(VerifyResult.REJECTED);
    }

    @Test
    void propertiesDefaultThresholdAndWindow() {
        CaptchaProperties properties = new CaptchaProperties(null, null, 0, 0);
        assertThat(properties.enabled()).isFalse();
        assertThat(properties.loginFailThreshold()).isEqualTo(3);
        assertThat(properties.loginFailWindowMinutes()).isEqualTo(15);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            200 | {"success":true} | 0 | PASSED
            200 | {"success":false,"error-codes":["invalid-input-response"]} | 0 | REJECTED
            200 | {"success":false,"error-codes":["timeout-or-duplicate"]} | 0 | REJECTED
            200 | {"success":false,"error-codes":["internal-error"]} | 0 | UNAVAILABLE
            200 | {"success":false,"error-codes":["invalid-input-secret"]} | 0 | UNAVAILABLE
            200 | {"success":false,"error-codes":["missing-input-secret"]} | 0 | UNAVAILABLE
            500 | {"success":false} | 0 | UNAVAILABLE
            200 | {broken | 0 | UNAVAILABLE
            200 | {"success":true} | 500 | UNAVAILABLE
            """)
    void classifiesSiteverifyResponse(int status, String body, long waitMillis, VerifyResult expected) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        try {
            server.createContext("/siteverify", exchange -> {
                try (exchange) {
                    if (waitMillis > 0) {
                        try {
                            Thread.sleep(waitMillis);
                        } catch (InterruptedException error) {
                            Thread.currentThread().interrupt();
                            return;
                        }
                    }
                    byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                    exchange.sendResponseHeaders(status, bytes.length);
                    exchange.getResponseBody().write(bytes);
                }
            });
            server.start();
            URI endpoint = URI.create("http://localhost:" + server.getAddress().getPort() + "/siteverify");
            var verifier = new TurnstileVerifier(new CaptchaProperties("site", "test-key", 3, 15),
                    new ObjectMapper(), endpoint, Duration.ofMillis(200));

            assertThat(verifier.verify("test-token", null)).isEqualTo(expected);
        } finally {
            server.stop(0);
        }
    }
}
