package com.koktelo.auth.bootstrap;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** koktelo.master.*: 최초 마스터 계정. 값은 환경변수로만 넣는다(KOKTELO_MASTER_EMAIL 등). */
@ConfigurationProperties(prefix = "koktelo.master")
public record MasterAccountProperties(String email, String password, String nickname) {

    private static final String DEFAULT_NICKNAME = "마스터";

    public MasterAccountProperties {
        nickname = nickname == null || nickname.isBlank() ? DEFAULT_NICKNAME : nickname;
    }

    boolean isConfigured() {
        return email != null && !email.isBlank() && password != null && !password.isBlank();
    }
}
