package com.koktelo.auth.service;

/** 재설정 링크 전달 경계(I/O). 지금은 로그 구현만 있고, 메일 발송이 필요해지면 SMTP 구현으로 바꾼다. */
public interface PasswordResetMailer {

    void send(String email, String link);
}
