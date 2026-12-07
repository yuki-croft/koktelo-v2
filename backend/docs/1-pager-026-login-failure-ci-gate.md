# 1-Pager 026: 로그인 실패 집계 · CAPTCHA 키 검사 · CI 게이트

- 작성일: 2026-12-07
- 상태: 완료
- 근거: 재점검 01 · 02 · 07 · 34, 결정 7(PR + 필수 CI). [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/026-login-failure-ci` · 마이그레이션 없음 · 선행 없음

## 1. 문제

| 번호 | 현상 | 원인 |
|---|---|---|
| 01 | 비밀번호를 계속 틀려도 로그인 CAPTCHA가 뜨지 않음 | `LoginService.authenticate`가 `BadCredentialsException`을 그대로 던진다. `AuthController.login`은 `ApiException`만 잡아서 `recordLoginFailure`를 부르지 않는다. 기존 `CaptchaWebTest`가 이미 실패한다("Wanted but not invoked: recordLoginFailure") |
| 02 | 키를 하나만 넣으면 가입이 막히거나 보호가 조용히 꺼짐 | `CaptchaProperties.enabled()`가 비밀 키 하나로만 판단한다 |
| 07 | 계약 문구("15분 안에 3번")와 실제 동작(15분 고정 구간)이 다름 | 문구 문제 |
| 34 | 테스트가 실패해도 배포됨 | CI가 없고 Docker 빌드는 `-x test`. DB 통합 테스트 7개 클래스가 환경변수가 없으면 조용히 건너뛴다 |

## 2. 설계

### 2-1. 01 — 틀린 비밀번호를 `INVALID_CREDENTIALS`로 바꿔 던진다

`backend/src/main/java/com/koktelo/auth/service/LoginService.java`

```java
import org.springframework.security.authentication.BadCredentialsException;
...
public User authenticate(String email, String password) {
    try {
        ...기존 그대로...
    } catch (AccountStatusException blocked) {
        throw blockedLogin(email, password);
    } catch (BadCredentialsException wrong) {
        throw new ApiException(ErrorCode.INVALID_CREDENTIALS);
    }
}
```

- `AuthenticationException` 전체를 잡지 않는다. `InternalAuthenticationServiceException`(DB 오류)은 500이어야 한다.
- 없는 이메일도 `DaoAuthenticationProvider`가 `BadCredentialsException`으로 바꿔 주므로(기본 `hideUserNotFoundExceptions=true`) 같은 경로를 탄다.
- `AuthController.login`과 전역 처리기의 `BadCredentialsException` 핸들러는 **그대로 둔다**(보안 필터 경로용).
- 클래스 주석의 "틀리면 BadCredentials(→ 401 INVALID_CREDENTIALS)"를 "틀리면 `ApiException(INVALID_CREDENTIALS)` — 컨트롤러가 실패를 집계한다"로 고친다.

### 2-2. 02 — CAPTCHA 키는 둘 다 있거나 둘 다 없어야 한다

`backend/src/main/java/com/koktelo/auth/captcha/CaptchaProperties.java`의 compact constructor 끝에 추가:

```java
if (siteKey.isEmpty() != secretKey.isEmpty()) {
    throw new IllegalStateException(
            "TURNSTILE_SITE_KEY와 TURNSTILE_SECRET_KEY는 둘 다 설정하거나 둘 다 비워야 해요.");
}
```

- `enabled()`는 그대로 둔다(이제 두 키가 항상 같이 있거나 같이 없다).
- 설정 바인딩 중 예외가 나면 서버가 시작하지 않는다. 의도한 동작이다.
- 클래스 주석에 "한쪽만 있으면 서버를 띄우지 않는다"를 추가한다.

### 2-3. 07 — 계약 문구

`frontend/API-CONTRACT.md` 196행의 "같은 IP의 실패가 15분 안에 3번 이상일 때만 필수"를 다음으로 바꾼다.

> 같은 IP의 실패가 **15분 단위 고정 구간**(정각 기준 00·15·30·45분에 초기화)마다 3번 이상이면 그 구간이 끝날 때까지 필수.

코드(`CaptchaGuard.windowStart`)는 바꾸지 않는다.

### 2-4. 34 — GitHub Actions CI

새 파일 `.github/workflows/ci.yml`:

```yaml
name: ci

on:
  pull_request:
  push:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_DB: koktelo_test
          POSTGRES_USER: koktelo
          POSTGRES_PASSWORD: koktelo
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U koktelo -d koktelo_test"
          --health-interval 5s --health-timeout 5s --health-retries 20
      mongo:
        image: mongo:7
        ports: ["27017:27017"]
    env:
      KOKTELO_IT_DB_URL: jdbc:postgresql://localhost:5432/koktelo_test
      KOKTELO_IT_DB_USER: koktelo
      KOKTELO_IT_DB_PASSWORD: koktelo
      MONGODB_URI: mongodb://localhost:27017/koktelo
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "21"
      - uses: gradle/actions/setup-gradle@v4
      - run: ./gradlew --no-daemon test
      - name: DB 통합 테스트가 건너뛰지 않았는지 확인
        run: |
          shopt -s nullglob
          files=(build/test-results/test/TEST-*IT.xml)
          if [ ${#files[@]} -eq 0 ]; then echo "DB 통합 테스트 결과가 없어요"; exit 1; fi
          for f in "${files[@]}"; do
            grep -q 'skipped="0"' "$f" || { echo "건너뛴 테스트: $f"; exit 1; }
          done
      - if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: backend-test-reports
          path: backend/build/reports/tests

  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "24"
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

- 잡 이름 `backend`·`frontend`가 브랜치 보호의 필수 검사 이름이 된다. 바꾸지 않는다.
- PostgreSQL 16은 로컬 검증(1-Pager 002)과 같은 주 버전이다. V1의 `anon`·`authenticated` 권한 블록은 역할이 없으면 건너뛰므로 일반 PostgreSQL에서도 마이그레이션이 된다.
- `backend/gradlew`는 git에 실행 권한(100755)으로 들어 있어 `chmod`가 필요 없다.
- Dockerfile의 `-x test`는 그대로 둔다. 테스트 관문은 CI와 브랜치 보호다.

### 2-5. CI에서 DB 테스트가 빠지면 실패하는 가드

새 파일 `backend/src/test/java/com/koktelo/CiDatabaseGuardTest.java`:

```java
/** CI(GitHub Actions는 CI=true)에서는 DB 통합 테스트용 DB 주소가 반드시 있어야 한다(1-Pager 026). */
@EnabledIfEnvironmentVariable(named = "CI", matches = "true")
class CiDatabaseGuardTest {

    @Test
    void integrationDatabaseIsConfigured() {
        assertThat(System.getenv("KOKTELO_IT_DB_URL"))
                .as("CI에서는 KOKTELO_IT_DB_URL이 있어야 DB 통합 테스트가 실행돼요")
                .isNotBlank();
    }
}
```

### 2-6. 작업 흐름 변경(결정 7)

- 이 PR부터 `main`에 직접 커밋하지 않는다. 브랜치 → PR → CI 통과 → 병합.
- 브랜치 보호 설정은 사용자가 한다([인계서 §6](../../재점검-구현-인계서.md)). 구현 담당은 PR 설명에 설정 방법을 적는다: Settings → Branches → Add rule → `main` → "Require a pull request before merging", "Require status checks to pass" → `backend`, `frontend` 선택.

## 3. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `backend/src/main/java/com/koktelo/auth/service/LoginService.java` | `BadCredentialsException` 변환, 주석 |
| `backend/src/main/java/com/koktelo/auth/captcha/CaptchaProperties.java` | 키 쌍 검사, 주석 |
| `backend/src/test/java/com/koktelo/auth/captcha/CaptchaPropertiesTest.java` | 새 파일 |
| `backend/src/test/java/com/koktelo/auth/service/LoginServiceTest.java` | 있으면 케이스 추가, 없으면 새 파일 |
| `backend/src/test/java/com/koktelo/auth/AuthDatabaseIT.java` | 가입 요청에 termsAgreed 추가(낡은 테스트 입력 보정, 사용자 승인) |
| `backend/src/test/java/com/koktelo/CiDatabaseGuardTest.java` | 새 파일 |
| `.github/workflows/ci.yml` | 새 파일 |
| `frontend/API-CONTRACT.md` | 196행 문구 |

## 4. 하지 말 것

- 실패 집계를 슬라이딩 윈도로 바꾸지 않는다(저장 구조 변경 필요, 07 결정).
- 테스트를 `@Disabled`로 끄거나 기대값을 바꿔 CI를 통과시키지 않는다.
- Dockerfile, Vercel 설정은 건드리지 않는다.

## 5. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 틀린 비밀번호 1번이 실패 1번으로 집계된다 | 웹 | 기존 `CaptchaWebTest`가 **수정 없이** 통과 |
| `LoginService`가 틀린 비밀번호에 `ApiException(INVALID_CREDENTIALS)`을 던진다. 정지 계정 + 맞는 비밀번호는 기존처럼 정지 안내 | 단위 | `LoginServiceTest`: `AuthenticationManager` 목이 `BadCredentialsException`/`LockedException`을 던지는 두 경우 |
| 키 조합 4가지 | 단위 | `CaptchaPropertiesTest`: 둘 다 빈 값 → `enabled()==false` / 둘 다 있음 → `true` / 사이트 키만 → `IllegalStateException` / 비밀 키만 → `IllegalStateException`. 공백만 있는 값은 빈 값으로 본다 |
| 키 하나만 있으면 앱이 뜨지 않는다 | 설정 | `ApplicationContextRunner` + `@EnableConfigurationProperties(CaptchaProperties.class)`에 `koktelo.captcha.site-key=x`만 넣으면 `context.getStartupFailure()`가 있음 |
| CI에서 DB 통합 테스트가 실행된다 | CI | 가드 테스트 + 워크플로의 XML 검사 단계 |

**완료 기준:** PR의 CI에서 `backend`·`frontend`가 통과하고, `backend` 로그에 `*DatabaseIT`가 실행(건너뜀 0)으로 찍힌다. 01은 "실패 → 통과" 증거로 이 PR의 CI 기록을 남긴다.

## 6. 검증 결과

- 2026-12-07 · [PR #3의 구현 검증 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/47843131660)에서 `backend`와 `frontend`가 통과했다.
- DB 통합 테스트는 7개 클래스에서 18개가 실행됐다. 백엔드 로그와 `TEST-*IT.xml` 검사 단계의 성공으로 건너뜀 0개를 확인했다.
- 기존 `CaptchaWebTest.wrongPasswordIsRecordedAsLoginFailure`는 변경 전 실패를 재현했고 변경 후 기존 단언으로 통과했다.
- `main` 브랜치 보호 설정은 이 PR 병합 후 사용자가 진행한다. PR 본문에 설정 방법을 기록했다.
