package com.koktelo.auth.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

class SmtpPasswordResetMailer implements PasswordResetMailer {

    private final JavaMailSender sender;
    private final PasswordResetProperties properties;

    SmtpPasswordResetMailer(JavaMailSender sender, PasswordResetProperties properties) {
        this.sender = sender;
        this.properties = properties;
    }

    @Override
    public void send(String email, String link) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(properties.mailFrom());
        message.setTo(email);
        message.setSubject("[Koktelo] 비밀번호 재설정 안내");
        message.setText("""
                비밀번호를 변경하려면 아래 링크를 열어 주세요.
                %s

                링크는 %d분 동안 한 번만 쓸 수 있어요.
                다시 요청하면 이 링크는 쓸 수 없어요.
                요청하지 않았다면 이 메일을 무시해 주세요.
                """.formatted(link, properties.tokenTtl().toMinutes()));
        sender.send(message);
    }
}
