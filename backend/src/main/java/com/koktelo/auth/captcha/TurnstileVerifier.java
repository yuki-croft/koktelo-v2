package com.koktelo.auth.captcha;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Cloudflare Turnstile 서버 검증(1-Pager 025). 토큰을 siteverify에 보내 success를 확인한다.
 * 네트워크 오류 · 시간 초과면 통과시키지 않는다. 로그에 토큰 · IP는 남기지 않는다.
 */
@Component
public class TurnstileVerifier {

    static final URI SITEVERIFY = URI.create("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    static final int TOKEN_MAX = 2048;
    private static final Duration TIMEOUT = Duration.ofSeconds(5);
    private static final Logger log = LoggerFactory.getLogger(TurnstileVerifier.class);

    private final CaptchaProperties properties;
    private final ObjectMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();

    public TurnstileVerifier(CaptchaProperties properties, ObjectMapper json) {
        this.properties = properties;
        this.json = json;
    }

    public boolean verify(String token, String remoteIp) {
        if (!properties.enabled()) {
            return true;
        }
        if (token == null || token.isBlank() || token.length() > TOKEN_MAX) {
            return false;
        }
        String form = "secret=" + encode(properties.secretKey()) + "&response=" + encode(token)
                + (remoteIp == null ? "" : "&remoteip=" + encode(remoteIp));
        HttpRequest request = HttpRequest.newBuilder(SITEVERIFY).timeout(TIMEOUT)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form)).build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            boolean success = response.statusCode() == 200 && json.readTree(response.body()).path("success").asBoolean();
            log.info("event=captcha.verified success={}", success);
            return success;
        } catch (IOException exception) {
            log.warn("event=captcha.verify_failed type={}", exception.getClass().getSimpleName());
            return false;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
