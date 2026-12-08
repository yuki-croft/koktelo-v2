package com.koktelo.user.dto;

import com.koktelo.user.domain.User;

/** 계정 응답. id는 문자열, joinedAt은 ISO 8601(UTC)이다. */
public record MeResponse(String id, String nickname, String email, String role, String joinedAt, boolean marketingAgreed) {

    public static MeResponse from(User user) {
        return new MeResponse(
                String.valueOf(user.getId()),
                user.getNickname(),
                user.getEmail(),
                user.getRole().value(),
                user.getCreatedAt().toString(),
                user.getMarketingAgreedAt() != null);
    }
}
