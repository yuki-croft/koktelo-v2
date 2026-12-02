package com.koktelo.user.domain;

import java.util.Arrays;

/** users.status 값. 운영자가 정지(suspended, 기간 있음)나 영구 정지(banned)를 건다. */
public enum UserStatus {
    ACTIVE("active"),
    SUSPENDED("suspended"),
    BANNED("banned");

    private final String value;

    UserStatus(String value) {
        this.value = value;
    }

    public String value() {
        return value;
    }

    public static UserStatus fromValue(String value) {
        return Arrays.stream(values())
                .filter(status -> status.value.equals(value))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("알 수 없는 status: " + value));
    }
}
