package com.koktelo.auth.captcha;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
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
    private static final Set<String> SERVICE_ERRORS =
            Set.of("missing-input-secret", "invalid-input-secret", "internal-error");
    private static final Logger log = LoggerFactory.getLogger(TurnstileVerifier.class);

    public enum VerifyResult { PASSED, REJECTED, UNAVAILABLE }

    private final CaptchaProperties properties;
    private final ObjectMapper json;
    private final URI siteverify;
    private final Duration timeout;
    private final HttpClient http;

    @Autowired
    public TurnstileVerifier(CaptchaProperties properties, ObjectMapper json) {
        this(properties, json, SITEVERIFY, TIMEOUT);
    }

    TurnstileVerifier(CaptchaProperties properties, ObjectMapper json, URI siteverify, Duration timeout) {
        this.properties = properties;
        this.json = json;
        this.siteverify = siteverify;
        this.timeout = timeout;
        this.http = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    public VerifyResult verify(String token, String remoteIp) {
        if (!properties.enabled()) {
            return VerifyResult.PASSED;
        }
        if (token == null || token.isBlank() || token.length() > TOKEN_MAX) {
            return VerifyResult.REJECTED;
        }
        String form = "secret=" + encode(properties.secretKey()) + "&response=" + encode(token)
                + (remoteIp == null ? "" : "&remoteip=" + encode(remoteIp));
        HttpRequest request = HttpRequest.newBuilder(siteverify).timeout(timeout)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form)).build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return unavailable("status_" + response.statusCode());
            }
            JsonNode body = json.readTree(response.body());
            if (body.path("success").asBoolean()) {
                log.info("event=captcha.verified result=passed");
                return VerifyResult.PASSED;
            }
            for (JsonNode code : body.path("error-codes")) {
                if (SERVICE_ERRORS.contains(code.asText())) {
                    return unavailable(code.asText());
                }
            }
            log.info("event=captcha.verified result=rejected");
            return VerifyResult.REJECTED;
        } catch (JsonProcessingException exception) {
            return unavailable("bad_json");
        } catch (IOException exception) {
            return unavailable(exception.getClass().getSimpleName());
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return unavailable("interrupted");
        }
    }

    private static VerifyResult unavailable(String reason) {
        if ("invalid-input-secret".equals(reason)) {
            log.error("event=captcha.unavailable reason={}", reason);
        } else {
            log.warn("event=captcha.unavailable reason={}", reason);
        }
        return VerifyResult.UNAVAILABLE;
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
