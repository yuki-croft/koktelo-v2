package com.koktelo.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * 개발용 전달 방식. 기본은 링크를 남기지 않고 요청 사실만 기록한다.
 * 링크 로그는 SMTP가 없고 링크 주소가 로컬일 때만 켜진다(PasswordResetMailConfig).
 */
public class LogPasswordResetMailer implements PasswordResetMailer {

    private static final Logger log = LoggerFactory.getLogger(LogPasswordResetMailer.class);
    private final boolean logLink;

    public LogPasswordResetMailer(boolean logLink) {
        this.logLink = logLink;
    }

    @Override
    public void send(String email, String link) {
        if (logLink) {
            log.warn("event=password_reset.link_issued link={} note=개발용_로그_운영에서_끌_것", link);
            return;
        }
        log.info("event=password_reset.link_issued delivery=disabled");
    }
}
