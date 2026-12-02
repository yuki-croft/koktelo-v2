package com.koktelo.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import java.text.Normalizer;
import org.junit.jupiter.api.Test;

class AccountInputsTest {

    @Test
    void emailIsTrimmedAndLowercased() {
        assertThat(AccountInputs.normalizeEmail("  Bar@Example.COM ")).isEqualTo("bar@example.com");
    }

    @Test
    void decomposedKoreanNicknameBecomesComposed() {
        String decomposed = Normalizer.normalize("칵테일러", Normalizer.Form.NFD);
        assertThat(decomposed).isNotEqualTo("칵테일러");
        assertThat(AccountInputs.normalizeNickname(" " + decomposed + " ")).isEqualTo("칵테일러");
    }

    @Test
    void passwordLimitIsCountedInUtf8Bytes() {
        AccountInputs.requirePasswordWithinLimit("가".repeat(24)); // 72바이트: 허용
        assertThatThrownBy(() -> AccountInputs.requirePasswordWithinLimit("가".repeat(25))) // 75바이트
                .isInstanceOf(ApiException.class)
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.PASSWORD_TOO_LONG);
    }
}
