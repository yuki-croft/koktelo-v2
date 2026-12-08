# 1-Pager 030: CAPTCHA 실패 구분 · 화면 복구

- 작성일: 2026-12-07
- 상태: 완료(수동 점검 대기)
- 근거: 재점검 03 · 04 · 05 · 06. [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/030-captcha-resilience` · 마이그레이션 없음 · 선행 026(`CaptchaProperties` 키 쌍 검사)

## 1. 문제

| 번호 | 현상 | 원인 |
|---|---|---|
| 05 | Cloudflare 쪽 장애인데 "보안 확인 실패"가 나와 다시 해도 해결되지 않음 | `TurnstileVerifier.verify`가 토큰 거절·시간 초과·통신 오류를 모두 `false`로 돌려준다 → 전부 `CAPTCHA_INVALID` |
| 06 | 실패 횟수 DB 장애 시 로그인 보호가 조용히 꺼짐 | 조회 실패는 0, 기록 실패는 무시, 로그 없음 |
| 03 · 04 | 설정 조회나 위젯 로딩이 실패하면 위젯이 사라지고 새로고침 말고는 복구 방법이 없음 | 조회 중·꺼짐·실패를 모두 "숨김"으로 처리. 위젯 오류는 빈 토큰으로만 바꾼다. `loadTurnstile`은 `onload` 뒤 `turnstile`이 없을 때 `loading`을 비우지 않는다 |

## 2. 정책

- **검증 서비스 장애는 계속 막는다(fail-closed).** 가입·로그인을 통과시키지 않고, 사용자가 원인을 알 수 있도록 503 `CAPTCHA_UNAVAILABLE`로 구분한다.
- **실패 횟수 저장소 장애는 지금처럼 열어 둔다(fail-open, 가용성 우선).** 대신 경고 로그를 남긴다. 저장소는 서비스 DB와 같은 PostgreSQL이라, 이것이 죽으면 로그인 자체가 안 되므로 열어 두어도 실제 노출은 작다.

## 3. 설계 — 백엔드

### 3-1. 검증 결과 세 가지 (`auth/captcha/TurnstileVerifier.java`)

```java
public enum VerifyResult { PASSED, REJECTED, UNAVAILABLE }

/** Cloudflare가 "토큰이 틀림"이 아니라 "우리 쪽 문제"라고 답하는 오류 코드 */
private static final Set<String> SERVICE_ERRORS =
        Set.of("missing-input-secret", "invalid-input-secret", "internal-error");

public TurnstileVerifier(CaptchaProperties properties, ObjectMapper json) {
    this(properties, json, SITEVERIFY, TIMEOUT);
}

/** 테스트용: 로컬 HTTP 서버 주소와 짧은 제한 시간 */
TurnstileVerifier(CaptchaProperties properties, ObjectMapper json, URI siteverify, Duration timeout) { ... }

public VerifyResult verify(String token, String remoteIp) {
    if (!properties.enabled()) return VerifyResult.PASSED;
    if (token == null || token.isBlank() || token.length() > TOKEN_MAX) return VerifyResult.REJECTED;
    ...요청 생성은 기존과 같음(siteverify · timeout 필드 사용)...
    try {
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) return unavailable("status_" + response.statusCode());
        JsonNode body = json.readTree(response.body());
        if (body.path("success").asBoolean()) return passed();
        for (JsonNode code : body.path("error-codes")) {
            if (SERVICE_ERRORS.contains(code.asText())) return unavailable(code.asText());
        }
        return rejected();
    } catch (JsonProcessingException e) {      // IOException보다 먼저
        return unavailable("bad_json");
    } catch (IOException e) {                  // 시간 초과(HttpTimeoutException) 포함
        return unavailable(e.getClass().getSimpleName());
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        return unavailable("interrupted");
    }
}
```

로그: `event=captcha.verified result=passed|rejected`, `event=captcha.unavailable reason={reason}`(WARN). `invalid-input-secret`이면 설정 오류이므로 ERROR로 남긴다. 토큰·IP는 남기지 않는다.

### 3-2. 오류 코드와 가드 (`CaptchaGuard`, `ErrorCode`)

- `ErrorCode`에 추가: `CAPTCHA_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "보안 확인 서비스에 잠시 문제가 있어요. 잠시 뒤 다시 시도해 주세요.")`
- `CaptchaGuard.check`:

```java
switch (verifier.verify(token, address.of(request))) {
    case PASSED -> { }
    case REJECTED -> throw new ApiException(ErrorCode.CAPTCHA_INVALID);
    case UNAVAILABLE -> throw new ApiException(ErrorCode.CAPTCHA_UNAVAILABLE);
}
```

`checkLogin`은 `authenticate` 전에 불리므로 `CAPTCHA_UNAVAILABLE`은 로그인 실패로 집계되지 않는다(의도).

- 06: `failureCount`의 `catch`에 `log.warn("event=captcha.counter_unavailable op=read type={}", ...)`, `recordLoginFailure`의 `catch`에 `op=write`. 반환값·동작은 그대로(fail-open). 클래스 주석에 §2의 정책을 적는다.

## 4. 설계 — 프런트엔드

### 4-1. 상태 판단 순수 함수 (`shared/captcha/captchaRule.ts`)

```ts
export type CaptchaPhase = 'hidden' | 'loading' | 'error' | 'ready'
export type ConfigState = { isPending: boolean; isError: boolean; data?: CaptchaConfig }

/**
 * 위젯 영역에 무엇을 보일지. 필요 없는 화면이면 hidden(로그인은 서버가 요구한 뒤부터 필요).
 * 필요한데 설정을 아직 못 받았으면 loading, 실패했으면 error, 꺼져 있으면 hidden.
 */
export function captchaPhase(mode: string, config: ConfigState, requested: boolean): CaptchaPhase {
  const needed = mode === 'signup' || (mode === 'login' && requested)
  if (!needed) return 'hidden'
  if (config.isError) return 'error'
  if (config.isPending || !config.data) return 'loading'
  if (!config.data.enabled || !config.data.siteKey) return 'hidden'
  return 'ready'
}
```

- `CAPTCHA_CODES`에 `'CAPTCHA_UNAVAILABLE'`을 더한다(위젯을 계속 보이고, 실패 뒤 새로 그린다).
- 기존 `captchaVisible`은 `captchaPhase(...) === 'ready'`로 대체하고 사용처가 없어지면 지운다.

### 4-2. 훅 (`features/account/useAuthCaptcha.ts`)

반환값에 `phase: captchaPhase(mode, config, requested || askedBefore)`와 `reloadConfig: () => void config.refetch()`를 더한다. `visible`은 `phase === 'ready'`로 계산한다.

### 4-3. 위젯 (`shared/captcha/Turnstile.tsx`)

- `loadTurnstile`: `onload` 뒤 `window.turnstile`이 없을 때와 `onerror` 둘 다에서 `loading = null`, `script.remove()`를 한 뒤 `reject`한다(다음 시도가 새 스크립트를 넣을 수 있게).
- 컴포넌트 안에 `status: 'loading' | 'ready' | 'error'`와 `attempt` 상태를 둔다. `useEffect` 의존성에 `attempt`를 더한다.
  - 스크립트 로딩 실패(`catch`), `api.render` 예외, `'error-callback'` → `status='error'`, `onToken('')`
  - `callback`(토큰 받음) → `status='ready'`
- `status === 'error'`이면 위젯 자리에 다음을 보인다:

```tsx
<div className="form-error" role="alert">
  <p>보안 확인을 불러오지 못했어요. 네트워크를 확인한 뒤 다시 불러와 주세요.</p>
  <button type="button" className="button button-glass button-small" onClick={() => setAttempt((n) => n + 1)}>
    다시 불러오기
  </button>
</div>
```

  `type="button"`이라 폼을 제출하지 않고, 입력한 값은 그대로 남는다.

### 4-4. 화면 (`features/account/AuthPage.tsx` 155행 부근)

```tsx
{captcha.phase === 'loading' && <p className="muted">보안 확인을 준비하는 중이에요…</p>}
{captcha.phase === 'error' && (
  <div className="form-error" role="alert">
    <p>보안 확인 설정을 불러오지 못했어요.</p>
    <button type="button" className="button button-glass button-small" onClick={captcha.reloadConfig}>다시 불러오기</button>
  </div>
)}
{captcha.phase === 'ready' && ( ...기존 Turnstile 블록... )}
```

제출 처리(121행 부근): `captcha.phase`가 `loading` 또는 `error`면 요청을 보내지 않고 `captcha.setMissing(true)`로 기존 "보안 확인을 완료해 주세요" 안내를 보인다. 스타일은 기존 `form-error`·`muted` 클래스만 쓰고 새 CSS는 만들지 않는다.

## 5. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `auth/captcha/TurnstileVerifier.java` | `VerifyResult`, 테스트용 생성자, 오류 분류 |
| `auth/captcha/CaptchaGuard.java` | 결과 분기, 경고 로그, 주석 |
| `common/error/ErrorCode.java` | `CAPTCHA_UNAVAILABLE` |
| `frontend/src/shared/captcha/captchaRule.ts` (+ `.test.ts`) | `captchaPhase`, 코드 추가 |
| `frontend/src/shared/captcha/Turnstile.tsx` | 상태·재시도, 스크립트 정리 |
| `frontend/src/features/account/useAuthCaptcha.ts`, `AuthPage.tsx` | phase·다시 불러오기 |
| `frontend/API-CONTRACT.md` | 503 `CAPTCHA_UNAVAILABLE`, 횟수 저장소 장애 시 정책 |

## 6. 하지 말 것

- 검증 서비스 장애 때 가입·로그인을 통과시키지 않는다.
- 실패 횟수 저장소 장애 때 로그인을 막지 않는다.
- 위젯 오류 때 폼을 초기화하거나 페이지를 새로 고치지 않는다.

## 7. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 응답별 분류: 성공 → PASSED, `invalid-input-response`·`timeout-or-duplicate` → REJECTED, `internal-error`·`invalid-input-secret` → UNAVAILABLE, HTTP 500 → UNAVAILABLE, 깨진 JSON → UNAVAILABLE, 제한 시간 초과 → UNAVAILABLE | 단위 | `TurnstileVerifierTest`: `com.sun.net.httpserver.HttpServer`를 `localhost:0`에 띄우고 테스트용 생성자에 주소와 200ms 제한을 넣는다. 시간 초과는 핸들러에서 500ms 대기 |
| 검증 서비스 장애 시 가입·로그인이 503 `CAPTCHA_UNAVAILABLE` | 웹 | `CaptchaWebTest`: 가짜 검증기가 `UNAVAILABLE` |
| 횟수 저장소 오류 시 로그인 진행 + 경고 로그 | 단위 | `CaptchaGuardTest`: 저장소 목이 `DataAccessException` → 예외 없이 0, 로그는 `OutputCaptureExtension`으로 `event=captcha.counter_unavailable` 확인 |
| 화면 상태 판단 | node 단위 | `captchaRule.test.ts`: 가입+조회 중 → loading, 가입+실패 → error, 가입+꺼짐 → hidden, 가입+켜짐 → ready, 로그인+미요구 → hidden(실패여도), 로그인+요구+실패 → error, `CAPTCHA_UNAVAILABLE`은 캡챠 오류 |
| 위젯 스크립트를 막았다가 풀면 "다시 불러오기"로 복구, 입력값 유지 | **수동** | 개발자 도구 Network request blocking에 `challenges.cloudflare.com` 추가 → 가입 화면에서 오류·버튼 확인 → 차단 해제 → 버튼 → 위젯 표시 → 가입 완료. 날짜·브라우저·결과 기록 |

## 8. 검증 결과

- 2026-12-08 · [구현 커밋 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/48004591791)에서 `backend`·`frontend` 통과. [DB 통합 테스트 게이트](https://github.com/yuki-croft/koktelo-v2/actions/runs/48004591791/job/147267649799#step:7:1) 통과, 10개 클래스에서 테스트 35개 실행, 건너뜀 0.
- 로컬 HTTP 서버 응답으로 토큰 거절과 검증 장애를 구분했다. 가입·로그인은 검증 장애를 503으로 응답하며, 실패 횟수 저장소 읽기·쓰기 오류는 경고를 남기고 로그인 흐름을 유지한다.
- 프런트엔드 단위 테스트에서 가입·로그인별 설정 표시 상태와 `CAPTCHA_UNAVAILABLE` 분류를 확인했다.
- [PR 최신 검사](https://github.com/yuki-croft/koktelo-v2/pull/7/checks)에서 검증 결과 기록 커밋의 CI를 확인할 수 있다.
- 수동 점검 대기. 개발 환경 브라우저에서 Turnstile 스크립트를 차단했다가 해제한 뒤 입력값이 유지되고 가입이 완료되는지 확인한다. 날짜, 브라우저, 결과를 이 절에 기록한다.
