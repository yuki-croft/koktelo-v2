package com.koktelo.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mail.MailSendException;

@ExtendWith(OutputCaptureExtension.class)
class PasswordResetMailListenerTest {

    @Test
    void failedMailIsRetriedOnceWithoutLoggingContents(CapturedOutput output) {
        PasswordResetMailer mailer = mock(PasswordResetMailer.class);
        String email = "recipient@example.test";
        String link = "http://localhost:3200/password/reset?token=test-token";
        var event = new PasswordResetMailRequested(email, link);
        willThrow(new MailSendException(link + " " + email)).given(mailer).send(email, link);

        assertThatCode(() -> new PasswordResetMailListener(mailer).send(event)).doesNotThrowAnyException();
        verify(mailer, times(2)).send(email, link);
        assertThat(event.toString()).isEqualTo("PasswordResetMailRequested[***]");
        assertThat(output).contains("event=password_reset.mail_failed attempt=1",
                        "event=password_reset.mail_failed attempt=2")
                .doesNotContain(email, link, "test-token");
    }
}
