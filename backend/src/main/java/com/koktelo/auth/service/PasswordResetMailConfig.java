package com.koktelo.auth.service;

import java.net.URI;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;

@Configuration
class PasswordResetMailConfig {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetMailConfig.class);

    @Bean
    PasswordResetMailer passwordResetMailer(ObjectProvider<JavaMailSender> senders, PasswordResetProperties properties) {
        JavaMailSender sender = senders.getIfAvailable();
        if (properties.requireMail() && (sender == null || properties.mailFrom().isBlank())) {
            throw new IllegalStateException("KOKTELO_REQUIRE_MAIL=true면 SPRING_MAIL_HOST와 KOKTELO_MAIL_FROM이 필요해요.");
        }
        if (sender != null) {
            if (properties.logLink()) {
                log.warn("event=password_reset.log_link_ignored reason=smtp_enabled");
            }
            return new SmtpPasswordResetMailer(sender, properties);
        }
        boolean logLink = properties.logLink() && isLocal(properties.linkBaseUrl());
        if (properties.logLink() && !logLink) {
            log.warn("event=password_reset.log_link_ignored reason=non_local_base_url");
        }
        log.warn("event=password_reset.mailer_selected type=log note=재설정_메일이_발송되지_않음");
        return new LogPasswordResetMailer(logLink);
    }

    /** 링크 주소의 호스트가 localhost · 127.0.0.1 · [::1]이면 true. 주소를 해석할 수 없으면 false. */
    static boolean isLocal(String baseUrl) {
        try {
            String host = URI.create(baseUrl).getHost();
            return "localhost".equals(host) || "127.0.0.1".equals(host) || "[::1]".equals(host);
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
