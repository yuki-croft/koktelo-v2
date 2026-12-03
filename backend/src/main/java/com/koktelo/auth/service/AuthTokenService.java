package com.koktelo.auth.service;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.user.domain.User;
import org.springframework.stereotype.Service;

/**
 * 가입 · 로그인 · 갱신 응답에 쓸 토큰 한 쌍(액세스 JWT + 갱신 토큰 원문)을 만든다.
 * 일부러 트랜잭션을 걸지 않는다: 재사용 탐지 시 RefreshTokenService가 계열 폐기를 커밋한 뒤 401을 던져야 하는데,
 * 바깥 트랜잭션이 있으면 그 예외로 폐기까지 롤백된다(회귀 테스트: RefreshReuseRevocationIT).
 */
@Service
public class AuthTokenService {

    private final AccessTokenIssuer accessTokenIssuer;
    private final RefreshTokenService refreshTokenService;

    public AuthTokenService(AccessTokenIssuer accessTokenIssuer, RefreshTokenService refreshTokenService) {
        this.accessTokenIssuer = accessTokenIssuer;
        this.refreshTokenService = refreshTokenService;
    }

    public IssuedTokens signIn(User user) {
        return new IssuedTokens(user, accessTokenIssuer.issue(user.getId()), refreshTokenService.startFamily(user));
    }

    public IssuedTokens refresh(String rawRefreshToken) {
        RefreshTokenService.Rotation rotation = refreshTokenService.rotate(rawRefreshToken);
        User user = rotation.user();
        return new IssuedTokens(user, accessTokenIssuer.issue(user.getId()), rotation.refreshToken());
    }

    public void logout(String rawRefreshToken) {
        refreshTokenService.revokeFamilyOf(rawRefreshToken);
    }

    /** refreshToken은 쿠키로만 내보내고 JSON 본문에는 넣지 않는다(계약 refresh_cookie). */
    public record IssuedTokens(User user, String accessToken, String refreshToken) {
    }
}
