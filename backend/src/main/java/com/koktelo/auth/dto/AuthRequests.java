package com.koktelo.auth.dto;

import com.koktelo.user.service.AccountInputs;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * 인증 API 요청 본문. 필드 이름은 계약과 같다.
 * 이메일 · 닉네임은 생성 시점에 정규화한다. Bean Validation은 객체가 만들어진 뒤에 돌기 때문에,
 * 이렇게 해야 앞뒤 공백이나 NFD 한글이 형식 오류로 거부되지 않는다.
 */
public final class AuthRequests {

    private static final String PASSWORD_RULE = "비밀번호는 8자 이상 72자 이하로 입력해 주세요.";
    private static final String NICKNAME_RULE = "닉네임은 한글 · 영문 · 숫자 · 밑줄로 2~20자 입력해 주세요.";

    private AuthRequests() {
    }

    /** POST /auth/signup */
    public record Signup(
            @NotBlank(message = "이메일을 입력해 주세요.")
            @Email(message = "이메일 형식이 올바르지 않아요.")
            @Size(max = 254, message = "이메일이 너무 길어요.")
            String email,
            @NotBlank(message = NICKNAME_RULE)
            @Pattern(regexp = AccountInputs.NICKNAME_PATTERN, message = NICKNAME_RULE)
            String nickname,
            @NotBlank(message = PASSWORD_RULE)
            @Size(min = AccountInputs.PASSWORD_MIN_LENGTH, max = AccountInputs.PASSWORD_MAX_BYTES,
                    message = PASSWORD_RULE)
            String password,
            @AssertTrue(message = "필수 약관(서비스 이용약관 · 개인정보 수집 및 이용)에 동의해야 가입할 수 있어요.")
            boolean termsAgreed,
            boolean marketingAgreed,
            /** Cloudflare Turnstile 토큰(1-Pager 025). 캡챠가 켜져 있으면 필수 */
            @Size(max = 2048) String captchaToken) {
        public Signup {
            email = AccountInputs.normalizeEmail(email);
            nickname = AccountInputs.normalizeNickname(nickname);
        }
    }

    /** POST /auth/login. 형식 검사는 최소로 하고, 맞지 않으면 인증 실패로 처리한다. */
    public record Login(
            @NotBlank(message = "이메일을 입력해 주세요.") @Size(max = 254, message = "이메일이 너무 길어요.")
            String email,
            @NotBlank(message = "비밀번호를 입력해 주세요.") @Size(max = 200, message = "비밀번호가 너무 길어요.")
            String password,
            /** 로그인 실패가 쌓인 IP에서만 필요한 Turnstile 토큰(1-Pager 025) */
            @Size(max = 2048) String captchaToken) {
        public Login {
            email = AccountInputs.normalizeEmail(email);
        }
    }

    /** POST /auth/password-reset-requests */
    public record PasswordResetRequest(
            @NotBlank(message = "이메일을 입력해 주세요.") @Size(max = 254, message = "이메일이 너무 길어요.")
            String email) {
        public PasswordResetRequest {
            email = AccountInputs.normalizeEmail(email);
        }
    }

    /** POST /auth/password-resets */
    public record PasswordReset(
            @NotBlank(message = "재설정 링크가 올바르지 않아요.") @Size(max = 200, message = "재설정 링크가 올바르지 않아요.")
            String token,
            @NotBlank(message = PASSWORD_RULE)
            @Size(min = AccountInputs.PASSWORD_MIN_LENGTH, max = AccountInputs.PASSWORD_MAX_BYTES,
                    message = PASSWORD_RULE)
            String password) {
    }

    /** PATCH /me/profile */
    public record ProfileUpdate(
            @NotBlank(message = NICKNAME_RULE)
            @Pattern(regexp = AccountInputs.NICKNAME_PATTERN, message = NICKNAME_RULE)
            String nickname) {
        public ProfileUpdate {
            nickname = AccountInputs.normalizeNickname(nickname);
        }
    }

    /** PATCH /me/marketing */
    public record MarketingUpdate(@NotNull(message = "수신 동의 여부를 보내 주세요.") Boolean agreed) {
    }
}
