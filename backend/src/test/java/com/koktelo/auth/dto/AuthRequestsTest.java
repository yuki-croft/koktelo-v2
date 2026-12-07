package com.koktelo.auth.dto;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.text.Normalizer;
import org.junit.jupiter.api.Test;

/** 회귀: 정규화가 검증보다 먼저 일어나야 한다(공백 · NFD 입력이 형식 오류로 거부되던 문제). */
class AuthRequestsTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void signupTrimsEmailBeforeValidation() {
        var request = new AuthRequests.Signup(" Bar@Example.com ", " 칵테일러 ", "secret123", true, false, null);

        assertThat(request.email()).isEqualTo("bar@example.com");
        assertThat(request.nickname()).isEqualTo("칵테일러");
        assertThat(validator.validate(request)).isEmpty();
    }

    @Test
    void decomposedHangulNicknamePassesPattern() {
        String nfd = Normalizer.normalize("바텐더", Normalizer.Form.NFD);

        var request = new AuthRequests.ProfileUpdate(nfd);

        assertThat(request.nickname()).isEqualTo("바텐더");
        assertThat(validator.validate(request)).isEmpty();
    }

    @Test
    void nullStaysNullSoNotBlankReportsIt() {
        var request = new AuthRequests.Login(null, "secret123", null);

        assertThat(validator.validate(request)).hasSize(1);
    }
}
