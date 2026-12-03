package com.koktelo.support;

import com.koktelo.auth.security.UserJwtAuthenticationConverter;
import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.auth.token.JwtConfig;
import com.koktelo.common.config.ClockConfig;
import com.koktelo.common.security.SecurityConfig;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.context.annotation.Import;

/**
 * @WebMvcTest에서 실제 보안 설정(JWT 검증 · 401/403 형식 · CORS)을 쓰기 위한 묶음.
 * 사용하는 테스트는 UserRepository를 @MockitoBean으로 제공해야 한다(JWT → 사용자 조회).
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Import({SecurityConfig.class, JwtConfig.class, AccessTokenIssuer.class, UserJwtAuthenticationConverter.class,
    ClockConfig.class})
public @interface WebSecurityTestSupport {
}
