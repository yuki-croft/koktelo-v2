package com.koktelo.helpdesk.ai;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * EXAONE 자동 답변 설정(1-Pager 009). 키는 환경변수 EXAONE_API_KEY로만 받고 toString에서 감춘다.
 * 키가 비어 있어도 서버는 시작하고, 자동 답변만 failed로 처리한다.
 */
@ConfigurationProperties("koktelo.ai")
public record AiProperties(
        String apiKey,
        String baseUrl,
        String model,
        Duration connectTimeout,
        Duration readTimeout,
        int maxAttempts,
        Duration lease,
        boolean workerEnabled) {

    public AiProperties {
        baseUrl = baseUrl == null || baseUrl.isBlank() ? "https://api.exaone.ai/v1" : baseUrl.strip();
        model = model == null || model.isBlank() ? "k-exaone_v2.5" : model.strip();
        connectTimeout = connectTimeout == null ? Duration.ofSeconds(5) : connectTimeout;
        readTimeout = readTimeout == null ? Duration.ofSeconds(180) : readTimeout;
        maxAttempts = maxAttempts <= 0 ? 3 : maxAttempts;
        lease = lease == null ? Duration.ofMinutes(5) : lease;
    }

    public boolean configured() {
        return apiKey != null && !apiKey.isBlank();
    }

    @Override
    public String toString() {
        return "AiProperties[baseUrl=" + baseUrl + ", model=" + model + ", configured=" + configured()
                + ", maxAttempts=" + maxAttempts + ", workerEnabled=" + workerEnabled + "]";
    }
}
