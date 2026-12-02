package com.koktelo.user.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.Locale;

/**
 * 계정 입력값 정규화 규칙. 형식 검사(길이 · 패턴)는 요청 DTO의 Bean Validation이 먼저 한다.
 * - 이메일: 앞뒤 공백 제거 + 소문자(DB에도 소문자 제약이 있다)
 * - 닉네임: 앞뒤 공백 제거 + NFC(같은 한글이 NFD로 들어와 중복 검사를 피하지 않게)
 * - 비밀번호: BCrypt는 72바이트까지만 쓰므로 UTF-8 기준 72바이트를 넘으면 거부한다
 */
public final class AccountInputs {

    public static final int PASSWORD_MIN_LENGTH = 8;
    public static final int PASSWORD_MAX_BYTES = 72;
    public static final int NICKNAME_MIN_LENGTH = 2;
    public static final int NICKNAME_MAX_LENGTH = 20;
    /** 한글 · 영문 · 숫자 · 밑줄 */
    public static final String NICKNAME_PATTERN = "^[가-힣A-Za-z0-9_]{2,20}$";

    private AccountInputs() {
    }

    public static String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    public static String normalizeNickname(String nickname) {
        return nickname == null ? null : Normalizer.normalize(nickname.trim(), Normalizer.Form.NFC);
    }

    public static void requirePasswordWithinLimit(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > PASSWORD_MAX_BYTES) {
            throw new ApiException(ErrorCode.PASSWORD_TOO_LONG);
        }
    }
}
