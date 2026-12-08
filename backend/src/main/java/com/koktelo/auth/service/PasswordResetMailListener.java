package com.koktelo.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
class PasswordResetMailListener {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetMailListener.class);
    static final int ATTEMPTS = 2;

    private final PasswordResetMailer mailer;

    PasswordResetMailListener(PasswordResetMailer mailer) {
        this.mailer = mailer;
    }

    @Async("mailExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void send(PasswordResetMailRequested event) {
        for (int attempt = 1; attempt <= ATTEMPTS; attempt++) {
            try {
                mailer.send(event.email(), event.link());
                log.info("event=password_reset.mail_sent attempt={}", attempt);
                return;
            } catch (RuntimeException exception) {
                log.warn("event=password_reset.mail_failed attempt={} type={}", attempt, exception.getClass().getName());
            }
        }
    }
}
