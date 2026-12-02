package com.koktelo.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * 개발용 전달 방식. 기본은 링크를 남기지 않고 요청 사실만 기록한다.
 * koktelo.password-reset.log-link=true일 때만 링크를 로그에 남긴다(토큰이 들어 있으므로 운영 금지).
 */
@Component
public class LogPasswordResetMailer implements PasswordResetMailer {

    private static final Logger log = LoggerFactory.getLogger(LogPasswordResetMailer.class);
    private final PasswordResetProperties properties;

    public LogPasswordResetMailer(PasswordResetProperties properties) {
        this.properties = properties;
    }

    @Override
    public void send(String email, String link) {
        if (properties.logLink()) {
            log.warn("event=password_reset.link_issued link={} note=개발용_로그_운영에서_끌_것", link);
            return;
        }
        log.info("event=password_reset.link_issued delivery=disabled");
    }
}
