package com.koktelo.user.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** UserRole · UserStatus ↔ 소문자 문자열 칼럼. */
public final class UserEnumConverters {

    private UserEnumConverters() {
    }

    @Converter(autoApply = true)
    public static class RoleConverter implements AttributeConverter<UserRole, String> {

        @Override
        public String convertToDatabaseColumn(UserRole role) {
            return role == null ? null : role.value();
        }

        @Override
        public UserRole convertToEntityAttribute(String value) {
            return value == null ? null : UserRole.fromValue(value);
        }
    }

    @Converter(autoApply = true)
    public static class StatusConverter implements AttributeConverter<UserStatus, String> {

        @Override
        public String convertToDatabaseColumn(UserStatus status) {
            return status == null ? null : status.value();
        }

        @Override
        public UserStatus convertToEntityAttribute(String value) {
            return value == null ? null : UserStatus.fromValue(value);
        }
    }
}
