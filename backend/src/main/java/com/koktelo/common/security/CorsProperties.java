package com.koktelo.common.security;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** koktelo.cors.allowed-origins: 다른 출처에서 직접 API를 부를 때 허용할 출처 목록. 비우면 교차 출처를 막는다. */
@ConfigurationProperties(prefix = "koktelo.cors")
public record CorsProperties(List<String> allowedOrigins) {

    public CorsProperties {
        allowedOrigins = allowedOrigins == null ? List.of()
                : allowedOrigins.stream().map(String::trim).filter(origin -> !origin.isEmpty()).toList();
    }
}
