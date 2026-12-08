# 1-Pager 029: 계정 복구 완성 (메일 발송 · 링크 1회 사용 · 즉시 로그아웃 · 토큰 정리)

- 작성일: 2026-12-07
- 상태: 완료(수동 점검 대기)
- 근거: 재점검 16 · 17 · 18 · 24, 기획 리뷰 2 · 3 · 6, 결정 1 · 2. [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/029-account-recovery` · 마이그레이션 `V21__auth_version.sql` · 선행 027(일일 정리)

## 1. 문제

| 번호 | 현상 | 원인 |
|---|---|---|
| 16 | "메일을 보냈어요"라고 하지만 메일이 오지 않음 | 메일러가 로그만 남기는 `LogPasswordResetMailer` 하나뿐 |
| 17 | 같은 재설정 링크로 동시에 두 번 비밀번호를 바꿀 수 있음 | 링크 조회와 "사용함" 표시 사이에 잠금이 없다 |
| 18 | 비밀번호를 바꿔도 다른 기기의 액세스 토큰이 최대 15분 유지됨 | 토큰 검사가 비밀번호 변경을 모른다 |
| 24 | 만료된 토큰 행이 계속 쌓임 | 정리 작업이 없다 |

**리뷰가 지적한 함정 세 가지와 이 설계의 답**

| 함정 | 답 |
|---|---|
| 발급은 사용자 → 토큰, 소비는 토큰 → 사용자 순서로 잠그면 교착 | 두 경로 모두 **사용자 행을 먼저** 잠근다 |
| JWT `iat`은 초 단위라 시각 비교는 같은 초의 정상 로그인까지 거절 | 시각 대신 **정수 버전(`auth_version`)** 을 비교한다 |
| 커밋 후 메모리 이벤트로 보내면 프로세스가 죽었을 때 재발송 불가 | 재발송을 보장하지 않는다(결정 1). 원문 링크를 저장하지 않고, 사용자가 **다시 요청**하면 새 링크가 나간다 |

## 2. 설계

### 2-1. 마이그레이션 `V21__auth_version.sql`

```sql
-- 1-Pager 029: 인증 버전. 비밀번호를 바꾸면 1 올리고, 버전이 다른 액세스 JWT · 갱신 토큰은 거절한다.
ALTER TABLE koktelo.users ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE koktelo.refresh_tokens ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
```

**전환:** 배포 전에 발급된 JWT에는 `ver`가 없다. 없으면 0으로 보고, 모든 사용자의 버전도 0이므로 배포 직후 아무도 로그아웃되지 않는다.

### 2-2. 사용자 잠금 (`user/repository/UserRepository.java`)

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select u from User u where u.id = :id")
Optional<User> findByIdForUpdate(@Param("id") Long id);

@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select u from User u where u.email = :email")
Optional<User> findByEmailForUpdate(@Param("email") String email);
```

### 2-3. `User` 엔티티

```java
@Column(name = "auth_version", nullable = false)
private int authVersion;

public int getAuthVersion() { return authVersion; }

public void changePasswordHash(String passwordHash, Instant now) {
    ...기존...
    this.authVersion++;   // 이 사용자의 기존 액세스 JWT · 갱신 토큰이 모두 무효가 된다
}
```

### 2-4. 링크 발급 (`PasswordResetRequestService`)

잠금 순서: **사용자 → 링크**. 메일은 커밋 뒤 별도 스레드에서 보낸다(요청 안에서 보내면 가입된 이메일만 응답이 느려져 가입 여부가 드러난다).

```java
public void request(String rawEmail) {
    userRepository.findByEmailForUpdate(AccountInputs.normalizeEmail(rawEmail)).ifPresent(this::issue);
}

private void issue(User user) {                       // user는 잠긴 상태
    Instant now = clock.instant();
    tokenRepository.deleteByUserAndUsedAtIsNull(user);
    String rawToken = OpaqueTokens.generate();
    tokenRepository.save(PasswordResetToken.issue(user, OpaqueTokens.hash(rawToken),
            now.plus(properties.tokenTtl()), now));
    events.publishEvent(new PasswordResetMailRequested(user.getEmail(), properties.linkFor(rawToken)));
}
```

- `PasswordResetMailer mailer` 의존을 지우고 `ApplicationEventPublisher events`를 주입한다.
- 클래스가 `@Transactional`이 아니면 붙인다(잠금은 트랜잭션 안에서만 의미가 있다).
- 새 `record PasswordResetMailRequested(String email, String link)`는 `toString()`을 재정의해 `"PasswordResetMailRequested[***]"`만 돌려준다(실수로 로그에 찍혀도 주소·링크가 나가지 않게).

### 2-5. 링크 소비 (`PasswordResetService.reset`)

잠금 순서: **사용자 → 링크**. 비밀번호 암호화(BCrypt, 느림)는 잠금 전에 한다.

```java
public void reset(String rawToken, String newPassword) {
    AccountInputs.requirePasswordWithinLimit(newPassword);
    String encoded = passwordEncoder.encode(newPassword);          // 1) 잠금 전에
    Instant now = clock.instant();
    String hash = OpaqueTokens.hash(rawToken);
    Long userId = tokenRepository.findUserIdByTokenHash(hash)       // 2) 잠금 없이 사용자 ID만
            .orElseThrow(PasswordResetService::invalid);
    User user = userRepository.findByIdForUpdate(userId)            // 3) 사용자 잠금
            .orElseThrow(PasswordResetService::invalid);
    if (tokenRepository.markUsedIfUsable(hash, now) == 0) {          // 4) 잠금 뒤 다시 확인하며 사용 표시
        throw invalid();
    }
    user.changePasswordHash(encoded, now);                           // 5) 비밀번호 + auth_version + 1
    refreshTokenService.revokeAllFor(user.getId());                  // 6) 갱신 토큰 전체 폐기
}

private static ApiException invalid() { return new ApiException(ErrorCode.RESET_TOKEN_INVALID); }
```

`PasswordResetTokenRepository`에 추가:

```java
@Query("select t.user.id from PasswordResetToken t where t.tokenHash = :hash")
Optional<Long> findUserIdByTokenHash(@Param("hash") String hash);

/** clearAutomatically를 쓰지 않는다: 잠가 둔 User가 영속성 컨텍스트에서 떨어지면 비밀번호 변경이 저장되지 않는다. */
@Modifying(flushAutomatically = true)
@Query("update PasswordResetToken t set t.usedAt = :now "
        + "where t.tokenHash = :hash and t.usedAt is null and t.expiresAt > :now")
int markUsedIfUsable(@Param("hash") String hash, @Param("now") Instant now);

@Modifying
@Query("delete from PasswordResetToken t where t.expiresAt < :before")
int deleteExpiredBefore(@Param("before") Instant before);
```

- 한 트랜잭션이므로 5)나 6)이 실패하면 4)도 롤백돼 링크가 소진되지 않는다.
- 같은 링크를 동시에 쓰면 두 번째 요청은 3)에서 기다렸다가 4)에서 0행 → `RESET_TOKEN_INVALID`.
- 재발급과 소비가 겹치면: 재발급이 먼저 잠그면 이전 링크를 지우므로 소비는 4)에서 0행. 소비가 먼저 잠그면 소비가 끝난 뒤 새 링크가 나간다. 어느 쪽이든 교착은 없다.
- `findByTokenHash`(EntityGraph)는 다른 곳에서 쓰지 않으면 지운다.

### 2-6. 즉시 로그아웃 (`auth_version`)

**액세스 JWT** — `AccessTokenIssuer`:

```java
/** 운영 코드는 이것만 쓴다. */
public String issue(User user) {
    return issue(user.getId(), user.getAuthVersion());
}

/** 기존 issue(Long userId)를 대체. 테스트가 사용자 엔티티 없이 토큰을 만들 때 쓴다. */
public String issue(Long userId, int authVersion) {
    ...기존 본문...
    .subject(String.valueOf(userId))
    .claim("ver", authVersion)
    ...
}
```

- `issue(Long userId)`는 지운다(버전 없이 발급하는 길을 남기지 않는다).
- `AuthTokenService.signIn`·`refresh`는 `accessTokenIssuer.issue(user)`를 부른다.
- 기존 테스트 14개 파일의 `accessTokenIssuer.issue(7L)` 같은 호출은 `issue(7L, 0)`으로 기계적으로 바꾼다(테스트 사용자의 버전은 기본값 0).
- 기존 `PasswordResetServiceTest`는 `findByTokenHash`를 목으로 쓰므로 2-5의 새 흐름(`findUserIdByTokenHash` → `findByIdForUpdate` → `markUsedIfUsable`)에 맞게 다시 쓴다.
- 클래스 주석의 클레임 목록에 `ver`를 더한다.

**검사** — `UserJwtAuthenticationConverter.convert`:

```java
User user = ...기존...;
if (user == null || user.isLoginBlocked(now) || versionOf(jwt) != user.getAuthVersion()) {
    throw new InvalidBearerTokenException("사용할 수 없는 계정의 토큰");
}

/** ver가 없으면(이 기능 이전 토큰) 0. 숫자가 아니면 -1(항상 거절). */
private static int versionOf(Jwt jwt) {
    Object value = jwt.getClaims().get("ver");
    if (value == null) return 0;
    return value instanceof Number number ? number.intValue() : -1;
}
```

변환기가 요청마다 이미 사용자를 읽으므로 추가 조회는 없다.

**갱신 토큰** — `RefreshToken` 엔티티:

```java
@org.hibernate.annotations.DynamicUpdate   // markRotated가 rotated_at만 쓰게(동시 폐기를 덮어쓰지 않음)
public class RefreshToken {
    @Column(name = "auth_version", nullable = false, updatable = false)
    private int authVersion;
    // issue(...)에서 this.authVersion = user.getAuthVersion();
    public int getAuthVersion() { return authVersion; }
}
```

`RefreshTokenService.rotate`의 `ACTIVE, ROTATED_WITHIN_GRACE` 분기, `isLoginBlocked` 검사 바로 뒤:

```java
if (current.getAuthVersion() != user.getAuthVersion()) {
    repository.revokeFamily(current.getFamilyId(), now);
    throw expired("auth_version");
}
```

- **갱신과 재설정이 겹칠 때:** 갱신이 재설정 커밋 전의 사용자(버전 0)를 읽으면 버전 0짜리 새 토큰이 나간다. 그 액세스 JWT는 다음 요청에서 변환기가 거절하고(사용자 버전 1), 그 갱신 토큰은 다음 회전에서 위 검사로 거절된다. 그래서 이전 세션은 살아나지 않는다.
- `@DynamicUpdate`가 없으면 `markRotated`의 UPDATE가 읽을 때의 `revoked_at = null`을 다시 써서, 동시에 실행된 전체 폐기를 지울 수 있다.

### 2-7. 메일 발송 (SMTP)

**의존성** — `backend/build.gradle.kts`: `implementation("org.springframework.boot:spring-boot-starter-mail")`.

**설정** — `application.yml`. `spring.mail.host`는 **넣지 않는다**(환경변수 `SPRING_MAIL_HOST`가 있을 때만 Spring이 `JavaMailSender`를 만든다).

```yaml
spring:
  mail:
    properties:
      mail.smtp.auth: true
      mail.smtp.starttls.enable: true
      mail.smtp.connectiontimeout: 5000
      mail.smtp.timeout: 5000
      mail.smtp.writetimeout: 5000

koktelo:
  password-reset:
    # 기존 token-ttl, link-base-url, log-link 아래에
    mail-from: ${KOKTELO_MAIL_FROM:}
    require-mail: ${KOKTELO_REQUIRE_MAIL:false}
```

`PasswordResetProperties`에 `String mailFrom`, `boolean requireMail`을 추가한다.

**메일러 선택** — 새 파일 `auth/service/PasswordResetMailConfig.java`. `LogPasswordResetMailer`는 `@Component`**만** 지운다.

- **`LogPasswordResetMailer.send()` 본문은 그대로 둔다.** `log-link=true`일 때 링크를 WARN으로 남기는 부분은 SMTP 없이 로컬에서 재설정을 확인하는 기존 개발 기능이다(`backend/README.md`, `backend/.env.example`). 기획서(재점검-수정-기획 §029)도 이 기능을 남기고 운영에서만 막기로 했다.
- 대신 아래 설정에서 **로컬 주소가 아니면 `log-link`를 켤 수 없게** 막는다. 이 검사는 `require-mail` 값과 관계없이 항상 한다. 그래서 SMTP 환경변수를 넣기 전에 029를 배포해도 운영에서 링크가 로그에 남을 수 없다.

```java
@Configuration
class PasswordResetMailConfig {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetMailConfig.class);

    @Bean
    PasswordResetMailer passwordResetMailer(ObjectProvider<JavaMailSender> senders, PasswordResetProperties properties) {
        if (properties.logLink() && !isLocal(properties.linkBaseUrl())) {
            throw new IllegalStateException(
                    "KOKTELO_PASSWORD_RESET_LOG_LINK는 재설정 링크 주소가 localhost·127.0.0.1일 때만 켤 수 있어요.");
        }
        JavaMailSender sender = senders.getIfAvailable();
        if (properties.requireMail()) {                       // 운영(Vercel)에서 KOKTELO_REQUIRE_MAIL=true
            if (sender == null || properties.mailFrom().isBlank()) {
                throw new IllegalStateException("KOKTELO_REQUIRE_MAIL=true면 SPRING_MAIL_HOST와 KOKTELO_MAIL_FROM이 필요해요.");
            }
            if (properties.logLink()) {
                throw new IllegalStateException("운영에서는 KOKTELO_PASSWORD_RESET_LOG_LINK를 켤 수 없어요.");
            }
        }
        if (sender == null) {
            log.warn("event=password_reset.mailer_selected type=log note=재설정_메일이_발송되지_않음");
            return new LogPasswordResetMailer(properties);
        }
        return new SmtpPasswordResetMailer(sender, properties);
    }

    /** 링크 주소의 호스트가 localhost · 127.0.0.1 · [::1]이면 true. 주소를 해석할 수 없으면 false. */
    static boolean isLocal(String baseUrl) {
        try {
            String host = URI.create(baseUrl).getHost();
            return "localhost".equals(host) || "127.0.0.1".equals(host) || "[::1]".equals(host);
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
```

- `link-base-url`의 기본값은 `http://127.0.0.1:3200`이다(`application.yml`). 운영은 `KOKTELO_WEB_BASE_URL`에 운영 주소가 들어가므로, 거기서 `log-link`를 켜면 서버가 시작하지 않는다.

**SMTP 메일러** — 새 파일 `auth/service/SmtpPasswordResetMailer.java`: `SimpleMailMessage`로 보낸다.

- 보낸 사람 `mailFrom`, 받는 사람 `email`, 제목 `[Koktelo] 비밀번호 재설정 안내`
- 본문: 링크, "링크는 30분 동안 한 번만 쓸 수 있어요.", "다시 요청하면 이 링크는 쓸 수 없어요.", "요청하지 않았다면 이 메일을 무시해 주세요." (30분은 `tokenTtl`에서 계산)
- 예외는 그대로 던진다(재시도는 리스너가 한다).

**비동기 발송** — 새 파일 `auth/service/PasswordResetMailListener.java`:

```java
@Component
class PasswordResetMailListener {

    static final int ATTEMPTS = 2;

    @Async("mailExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void send(PasswordResetMailRequested event) {
        for (int attempt = 1; attempt <= ATTEMPTS; attempt++) {
            try {
                mailer.send(event.email(), event.link());
                log.info("event=password_reset.mail_sent attempt={}", attempt);
                return;
            } catch (RuntimeException exception) {
                log.warn("event=password_reset.mail_failed attempt={} type={}", attempt, exception.getClass().getName());
            }
        }
    }
}
```

`common/config/AsyncConfig.java`에 `mailExecutor`(코어 1, 최대 2, 큐 50, `DiscardPolicy` + 경고 로그)를 기존 실행기와 같은 모양으로 추가한다. 큐가 넘쳐도 요청 스레드에 예외가 가면 안 된다(가입된 이메일만 오류가 나면 가입 여부가 드러난다).

**응답은 그대로:** `PasswordResetController`의 재설정 요청 `POST /api/v1/auth/password-reset-requests`는 가입 여부·발송 결과와 관계없이 지금처럼 204다.

### 2-8. 화면 문구 (`frontend/src/features/account/AuthPage.tsx`)

`forgot` 성공 문구(85행 부근)를 바꾼다.

> 이 이메일로 가입한 계정이 있다면 몇 분 안에 재설정 메일이 도착해요. 메일이 오지 않으면 스팸함을 확인하고 다시 요청해 주세요. 다시 요청하면 이전 링크는 쓸 수 없어요.

### 2-9. 토큰 정리 (24)

- `RefreshTokenRepository`: `@Modifying @Query("delete from RefreshToken t where t.expiresAt < :before") int deleteExpiredBefore(@Param("before") Instant before);`
- `DailyHousekeeping`에 `tokensRemoved` 단계: 갱신 토큰은 **만료 후 7일**, 재설정 링크는 **만료 후 1일**이 지난 행을 지운다. 회전·폐기됐지만 아직 만료되지 않은 갱신 토큰은 재사용 탐지에 필요하므로 남긴다.

## 3. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `db/migration/V21__auth_version.sql` | 새 파일 |
| `user/domain/User.java`, `user/repository/UserRepository.java` | 버전, 잠금 조회 |
| `auth/domain/RefreshToken.java` | `@DynamicUpdate`, `authVersion` |
| `auth/repository/PasswordResetTokenRepository.java`, `RefreshTokenRepository.java` | 2-5, 2-9 |
| `auth/service/PasswordResetRequestService.java`, `PasswordResetService.java` | 2-4, 2-5 |
| `auth/service/RefreshTokenService.java`, `AuthTokenService.java` | 버전 검사, `issue(User)` |
| `auth/token/AccessTokenIssuer.java`, `auth/security/UserJwtAuthenticationConverter.java` | `ver` |
| `auth/service/PasswordResetMailConfig.java`, `SmtpPasswordResetMailer.java`, `PasswordResetMailListener.java`, `PasswordResetMailRequested.java` | 새 파일 |
| `auth/service/LogPasswordResetMailer.java`, `PasswordResetProperties.java` | `@Component`만 제거(`send()` 본문은 유지), 속성 2개(`mailFrom`, `requireMail`) |
| `common/config/AsyncConfig.java` | `mailExecutor` |
| `common/jobs/DailyHousekeeping.java` | 토큰 정리 |
| `backend/build.gradle.kts`, `application.yml` | 메일 의존성·설정 |
| `frontend/src/features/account/AuthPage.tsx` | 안내 문구 |
| `frontend/API-CONTRACT.md` | 재설정 후 즉시 로그아웃(모든 기기), 메일 안내·재요청 규칙, `ver` 클레임 |
| `backend/docs/deploy-vercel.md` | 메일 환경변수 목록 |

## 4. 하지 말 것

- 링크 원문이나 토큰을 DB·로그에 저장하지 않는다. **예외는 기존 개발 기능 하나뿐이다.** `LogPasswordResetMailer`가 `log-link=true`일 때 남기는 링크 로그이고, 2-7의 검사로 로컬 주소에서만 켜진다. 새로 만드는 코드(SMTP 메일러, 리스너, `PasswordResetMailRequested.toString`, 실패 로그)에는 링크·토큰·이메일을 남기지 않는다.
- 요청 스레드에서 메일을 보내지 않는다.
- `markUsedIfUsable`에 `clearAutomatically = true`를 붙이지 않는다.
- 토큰 행을 사용자 행보다 먼저 잠그지 않는다.
- 시각(`iat`, `password_changed_at`) 비교로 토큰을 무효화하지 않는다.

## 5. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 같은 링크를 동시에 쓰면 하나만 성공 | DB 통합 | `PasswordResetDatabaseIT.concurrentConsumeSucceedsOnce`: 두 스레드가 래치로 동시에 `reset` → 성공 1, `RESET_TOKEN_INVALID` 1 |
| 재발급과 이전 링크 소비가 겹쳐도 교착 없음 | DB 통합 | `PasswordResetDatabaseIT.reissueAndConsumeDoNotDeadlock`: 20회 반복, `RESET_TOKEN_INVALID` 외의 예외(교착·잠금 시간 초과)가 없고, 끝난 뒤 미사용 링크는 최대 1개 |
| 비밀번호 저장 전에 실패하면 링크가 소진되지 않음 | 단위 | `PasswordResetServiceTest`: 암호화가 예외 → `markUsedIfUsable` 미호출. DB 통합: `revokeAllFor`가 예외를 던지게 한 뒤 링크 `used_at`이 null |
| 같은 초 안에서 재설정 전 토큰은 거절, 재설정 후 토큰은 허용 | 단위(고정 시계) | `UserJwtAuthenticationConverterTest`: 같은 `Clock`으로 버전 0 토큰 발급 → 사용자 버전 1로 변경 → 버전 1 토큰 발급 → 앞 토큰 401, 뒤 토큰 통과. `ver` 없는 토큰 + 사용자 버전 0 → 통과 |
| 갱신과 재설정이 겹쳐도 이전 세션이 살아나지 않음 | DB 통합 | `PasswordResetDatabaseIT.staleRefreshCannotRevive`: 로그인 → 재설정 → 버전 0인 갱신 토큰 행을 직접 넣어 겹친 경우를 재현 → `rotate`가 `SESSION_EXPIRED`, 그 family 폐기 |
| 발송 실패에도 응답이 같음, 재시도 1번 | 단위 · 웹 | `PasswordResetMailListenerTest`: 메일러가 계속 예외 → 2번 시도, 예외가 밖으로 나가지 않음. 기존 forgot 웹 테스트(가입·미가입 같은 응답) 유지 |
| 메일러 선택과 시작 검사 | 설정 | `PasswordResetMailConfigTest`(`ApplicationContextRunner`): 발신기 없음 → Log, 있음 → Smtp, `require-mail=true` + 발신기 없음 → 시작 실패, `require-mail=true` + `log-link=true` → 시작 실패, `log-link=true` + `link-base-url=https://koktelo.example` → 시작 실패(`require-mail=false`여도), `log-link=true` + `http://127.0.0.1:3200` + 발신기 없음 → Log로 시작 |
| 만료 토큰 정리 | DB 통합 | `PasswordResetDatabaseIT.housekeepingRemovesExpiredTokens` |
| 테스트 메일함에서 링크를 받아 비밀번호 변경 후 로그인, 다른 기기의 로그인 즉시 끊김 | **수동** | 아래 결과에 날짜·메일함 종류·결과 기록 |

## 6. 검증 결과

- 2026-12-08 · [구현 커밋 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/48003496153)에서 `backend`·`frontend` 통과. [DB 통합 테스트 게이트](https://github.com/yuki-croft/koktelo-v2/actions/runs/48003496153/job/147264009480#step:7:1) 통과, 10개 클래스에서 테스트 35개 실행, 건너뜀 0.
- 링크 동시 사용, 재발급과 사용 경합 20회, 토큰 소비 롤백, 이전 세션 무효화, 만료 토큰 정리를 PostgreSQL에서 확인했다.
- 운영 주소에서 링크 로그를 켜면 시작이 실패하고, 로컬 주소에서 SMTP가 없을 때 개발 메일러를 선택하는 것을 확인했다. SMTP 실패를 두 번 기록할 때 링크·토큰·이메일은 로그에 남지 않았다.
- [PR 최신 검사](https://github.com/yuki-croft/koktelo-v2/pull/6/checks)에서 검증 결과 기록 커밋의 CI를 확인할 수 있다.
- 수동 점검 대기. 배포 전 SMTP 환경변수와 Production의 `KOKTELO_PASSWORD_RESET_LOG_LINK` 비활성화를 확인한다. 배포 후 날짜, SMTP 또는 테스트 메일함 종류, 메일 도착 시간, 재설정 후 로그인 결과와 다른 브라우저 세션의 무효화 결과를 기록한다.
