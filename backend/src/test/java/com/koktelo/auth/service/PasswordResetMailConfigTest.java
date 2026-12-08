package com.koktelo.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;

@ExtendWith(OutputCaptureExtension.class)
class PasswordResetMailConfigTest {

    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withUserConfiguration(PasswordResetMailConfig.class, PropertiesConfig.class);

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(PasswordResetProperties.class)
    static class PropertiesConfig {
    }

    @Test
    void noSenderSelectsLogMailerAndWarns(CapturedOutput output) {
        context.run(ctx -> assertThat(ctx.getBean(PasswordResetMailer.class)).isInstanceOf(LogPasswordResetMailer.class));
        assertThat(output).containsOnlyOnce("event=password_reset.mailer_selected");
    }

    @Test
    void senderSelectsSmtpMailer() {
        context.withBean(JavaMailSender.class, () -> mock(JavaMailSender.class))
                .run(ctx -> assertThat(ctx.getBean(PasswordResetMailer.class)).isInstanceOf(SmtpPasswordResetMailer.class));
    }

    @Test
    void requireMailFailsWithoutSender() {
        context.withPropertyValues("koktelo.password-reset.require-mail=true",
                        "koktelo.password-reset.mail-from=reset@example.test")
                .run(ctx -> assertThat(ctx).hasFailed()
                        .getFailure().hasRootCauseMessage(
                                "KOKTELO_REQUIRE_MAIL=true면 SPRING_MAIL_HOST와 KOKTELO_MAIL_FROM이 필요해요."));
    }

    @Test
    void requiredSmtpStartsAndIgnoresLogLink(CapturedOutput output) {
        context.withBean(JavaMailSender.class, () -> mock(JavaMailSender.class))
                .withPropertyValues("koktelo.password-reset.require-mail=true",
                        "koktelo.password-reset.mail-from=reset@example.test",
                        "koktelo.password-reset.log-link=true")
                .run(ctx -> assertThat(ctx.getBean(PasswordResetMailer.class)).isInstanceOf(SmtpPasswordResetMailer.class));
        assertThat(output).containsOnlyOnce("event=password_reset.log_link_ignored reason=smtp_enabled");
    }

    @Test
    void productionLinkLoggingIsIgnoredWithoutSmtp(CapturedOutput output) {
        String link = "https://koktelo.example/password/reset?token=non-local-fixture";
        context.withPropertyValues("koktelo.password-reset.log-link=true",
                        "koktelo.password-reset.link-base-url=https://koktelo.example")
                .run(ctx -> {
                    var mailer = ctx.getBean(PasswordResetMailer.class);
                    assertThat(mailer).isInstanceOf(LogPasswordResetMailer.class);
                    mailer.send("recipient@example.test", link);
                });
        assertThat(output).containsOnlyOnce("event=password_reset.log_link_ignored reason=non_local_base_url");
        assertThat(output).doesNotContain("non-local-fixture");
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://localhost:3200", "http://127.0.0.1:3200", "http://[::1]:3200"})
    void localLinkLoggingStartsWithLogMailer(String url, CapturedOutput output) {
        String link = url + "/password/reset?token=local-fixture";
        context.withPropertyValues("koktelo.password-reset.log-link=true",
                        "koktelo.password-reset.link-base-url=" + url)
                .run(ctx -> {
                    var mailer = ctx.getBean(PasswordResetMailer.class);
                    assertThat(mailer).isInstanceOf(LogPasswordResetMailer.class);
                    mailer.send("recipient@example.test", link);
                });
        assertThat(output).contains(link);
    }
}
