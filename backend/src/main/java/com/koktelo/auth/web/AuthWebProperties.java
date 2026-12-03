package com.koktelo.auth.web;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 쿠키를 쓰는 인증 요청(가입 · 로그인 · 갱신 · 로그아웃)의 출처 검사와 갱신 쿠키 속성.
 * allowedOrigins는 정확히 같은 문자열만 허용한다(예: https://koktelo.com).
 * platformHosts는 Vercel이 넣어 주는 배포 호스트(VERCEL_URL 등, 스킴 없음)로, https:// 출처로 함께 허용한다.
 * Preview 배포마다 바뀌는 주소를 손으로 등록하지 않기 위해서다. 빈 값은 무시한다.
 */
@ConfigurationProperties("koktelo.auth")
public record AuthWebProperties(List<String> allowedOrigins, List<String> platformHosts, boolean refreshCookieSecure) {

    public AuthWebProperties {
        allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
        platformHosts = platformHosts == null ? List.of() : List.copyOf(platformHosts);
    }

    /** 검사에 쓰는 최종 출처 집합. */
    public Set<String> effectiveOrigins() {
        Set<String> origins = new LinkedHashSet<>();
        allowedOrigins.stream().map(String::trim).filter(origin -> !origin.isEmpty()).forEach(origins::add);
        platformHosts.stream().map(String::trim).filter(host -> !host.isEmpty())
                .map(host -> "https://" + host).forEach(origins::add);
        return Set.copyOf(origins);
    }
}
