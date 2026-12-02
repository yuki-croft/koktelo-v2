package com.koktelo.user.domain;

import java.util.Arrays;

/** users.role 값. DB와 API에는 소문자(member, admin, master)로 쓴다. */
public enum UserRole {
    MEMBER("member"),
    ADMIN("admin"),
    MASTER("master");

    private final String value;

    UserRole(String value) {
        this.value = value;
    }

    public String value() {
        return value;
    }

    /** Spring Security 권한 이름. 예) ROLE_ADMIN */
    public String authority() {
        return "ROLE_" + name();
    }

    public static UserRole fromValue(String value) {
        return Arrays.stream(values())
                .filter(role -> role.value.equals(value))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("알 수 없는 role: " + value));
    }
}
