package com.koktelo.auth.dto;

import com.koktelo.user.dto.MeResponse;

/** 계약 AuthResponse { accessToken, user: Me }. 갱신 토큰은 본문에 넣지 않는다(쿠키 전용). */
public record AuthResponse(String accessToken, MeResponse user) {
}
