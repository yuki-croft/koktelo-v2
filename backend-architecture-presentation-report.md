# 콕텔로 백엔드 구조 발표 보고서

- 기준: 저장소 `main` 브랜치의 실제 코드 (2026-12-05 기준, 1-Pager 001~019)
- 스택: Spring Boot 3.5 · Java 21 · Spring Security(JWT) · JPA와 JDBC · Flyway · PostgreSQL(Supabase) · EXAONE API
- 배포: Vercel 프로젝트 하나에 서비스 2개를 둔다. 프론트는 `web`(Vite 정적 빌드)이고, 백엔드는 `api`(Docker 컨테이너)다. 설정은 `vercel.json`과 `backend/Dockerfile`에 있고, 자세한 내용은 `backend/docs/deploy-vercel.md`에 있다.

이 문서의 클래스 이름과 경로는 모두 실제로 있는 파일이다. 발표는 **레시피 글 등록 요청 하나**(`POST /api/v1/posts`)가 서버를 통과하는 순서대로 진행한다.

## 1. 배포 구조와 출처(SOP)

```mermaid
flowchart LR
    B[브라우저] -->|https://도메인/...| V[Vercel 라우팅 · vercel.json rewrites]
    V -->|/api/*| API[api 서비스 · Spring Boot 컨테이너 · 8080]
    V -->|그 밖의 경로| WEB[web 서비스 · Vite 정적 파일]
    API --> DB[(Supabase PostgreSQL)]
    API --> AI[EXAONE API]
```

- **배포 환경(같은 출처):** 화면과 API가 같은 도메인을 쓴다(`/api/*`만 컨테이너로 보낸다). 스킴·호스트·포트가 같으므로 브라우저의 동일 출처 정책(SOP) 안에서 동작하고, CORS가 필요 없다.
- **개발 환경(같은 출처):** 개발 서버(3200)는 Vite 프록시가 `/api`를 8080으로 넘긴다. 브라우저 입장에서는 역시 같은 출처다.
- **교차 출처가 되는 경우:** 프론트를 `npm run dev:cors`로 켜면 3200의 화면이 8080 API를 직접 부른다. 포트가 달라 교차 출처가 되므로 서버의 CORS 필터가 허용해야 응답을 읽을 수 있다(5장 시연).
- **SSR과의 차이:** 이 프로젝트는 SSR이 아니라 CSR(브라우저에서 React 실행)이다. SSR 서버가 백엔드를 부르는 서버 간 요청은 SOP 대상이 아니다. CORS가 필요한지는 **브라우저가 실제로 부르는 주소의 출처**로 판단한다.

## 2. 요청이 지나가는 순서

```mermaid
flowchart TD
    A[브라우저 · JSON UTF-8] --> T[내장 Tomcat · 서블릿 컨테이너]
    subgraph S1[서블릿 컨테이너가 관리 · 필터 체인]
      F1[CharacterEncodingFilter · UTF-8 강제]
      F2[RequestTraceFilter · 요청 ID · MDC · 응답 헤더 · 요청 로그]
      F3[Spring Security FilterChainProxy · CorsFilter → JWT 인증 → 인가]
      F1 --> F2 --> F3
    end
    T --> F1
    F3 -->|프리플라이트 OPTIONS는 여기서 응답| A
    F3 --> D[DispatcherServlet]
    subgraph S2[스프링 컨테이너가 관리]
      I[ApiHandlerLogInterceptor · preHandle]
      C[PostController · JSON 역직렬화 · @Valid 검증]
      P[AOP 프록시 · @Around → @Before → @Transactional]
      SV[PostCommandService]
      R[Repository · JPA와 JDBC]
      EH[ApiExceptionHandler · @RestControllerAdvice]
      I --> C --> P --> SV --> R
    end
    D --> I
    R --> DB[(PostgreSQL)]
    SV -. 예외 .-> EH
    C -. 검증 실패 .-> EH
    EH --> AC[인터셉터 afterCompletion · 예외와 상태 기록]
    R --> AC
    AC --> F2end[RequestTraceFilter · 상태와 소요 시간 로그]
    F2end --> A
```

| 단계 | 누가 관리 | 클래스(파일) | 하는 일 |
|---|---|---|---|
| 필터 | 서블릿 컨테이너(Tomcat) | Boot 자동 `CharacterEncodingFilter`(`application.yml`의 `server.servlet.encoding`) | 요청 본문을 읽기 전에 UTF-8로 맞추고, 응답에도 UTF-8을 강제한다(`force: true`). |
| 필터 | 서블릿 컨테이너 | `common/web/RequestTraceFilter` | **request와 response를 둘 다 다룬다.** 요청 헤더의 `X-Request-Id`를 읽거나 새로 만들어 MDC에 넣고, 응답 헤더에 쓴다. 끝나면 메서드·경로·상태·시간을 한 줄 로그로 남긴다. 처리되지 않은 예외는 ERROR로 남기고 컨테이너에 넘긴다. |
| 필터 | 서블릿 컨테이너(보안 필터 체인) | `common/security/SecurityConfig` | CORS(`CorsConfigurationSource`), JWT 인증(Bearer), 경로별 권한(`/api/v1/admin/**`는 ADMIN·MASTER)을 처리한다. 401·403은 `ProblemDetailSecurityHandler`가 같은 JSON 형식으로 쓴다. |
| 서블릿 | 서블릿 컨테이너 | `DispatcherServlet` | 요청 URL로 컨트롤러 메서드(핸들러)를 고른다. |
| 인터셉터 | 스프링 컨테이너(빈) | `common/web/ApiHandlerLogInterceptor` 와 `WebMvcConfig` | DispatcherServlet과 컨트롤러 사이에서 실행된다. 예외 발생 처리는 7장에 있다. |
| 컨트롤러 | 스프링 | `community/web/PostController` | JSON을 DTO로 역직렬화하고 `@Valid`로 검증한다. |
| AOP 와 트랜잭션 | 스프링(프록시) | `common/logging/ServiceLoggingAspect`, `@Transactional` | 8장, 9장 |
| 예외 → 응답 | 스프링 | `common/error/ApiExceptionHandler` | 모든 MVC 예외를 `ProblemDetail` JSON(`code`, `errors`)으로 바꾼다. |

필터는 서블릿 컨테이너가 DispatcherServlet **앞에서** 실행하므로, 컨트롤러가 없는 요청(프리플라이트, 401)도 처리할 수 있다. 인터셉터는 스프링이 핸들러를 고른 **뒤에** 실행되므로, 어떤 컨트롤러 메서드가 처리했는지 알 수 있다.

## 3. 패키지 구성

기능(도메인)별로 패키지를 나누고, 각 기능 안을 계층별로 나눈다. `common`은 모든 기능이 함께 쓰는 웹·보안·로깅·오류 처리다.

```
com.koktelo
├─ common        config(Async · Clock) · error(ErrorCode · ApiException · ApiExceptionHandler)
│                logging(ServiceLoggingAspect) · security(SecurityConfig · CORS) · web(Filter · Interceptor · 페이지)
├─ auth          회원가입 · 로그인 · JWT 발급 · 갱신 토큰 · 비밀번호 재설정 · 마스터 계정
├─ user          내 정보 · 정지/해제(관리 조치 기록)
├─ catalog       칵테일 도감 · 재료 검색
├─ community     게시판 · 글 · 레시피 · 댓글 · 좋아요 · 신고
│   ├─ abv       레시피 도수 AI 계산(공식 값 → EXAONE 재계산 · 결과 검사)
│   └─ censor    레시피 욕설 AI 검열(* 가리기)
├─ favorite      즐겨찾기
├─ notification  알림
├─ helpdesk      고객 지원 · AI 상담(스트리밍) · 문의 · AI 답변 · 민원 통계
│   └─ ai        EXAONE 클라이언트 · 프롬프트 · 작업자
└─ admin         관리자 API(커뮤니티 · 사용자 · 고객 지원 · 통계)

기능 안의 계층:  web(Controller) → service → repository → domain(Entity),  dto(요청/응답 record)
```

DB 스키마는 `src/main/resources/db/migration/V1~V14`(Flyway)로 관리한다. 서버를 시작하면 차례로 적용된다.

## 4. 인코딩과 디코딩

| 대상 | 인코딩(보낼 때 · 저장할 때) | 디코딩(받을 때 · 확인할 때) | 위치 |
|---|---|---|---|
| 요청·응답 본문 | 응답 JSON을 UTF-8로 쓴다(`force: true`) | 요청 바이트를 UTF-8 문자로 읽는다 | `CharacterEncodingFilter`(`application.yml`) |
| JSON ↔ 객체 | 응답 DTO(record) → JSON 직렬화 | 요청 JSON → DTO 역직렬화 | Jackson(Spring MVC 메시지 컨버터) |
| URL 쿼리 | 프론트 `URLSearchParams`가 퍼센트 인코딩(`유자+진` → `%EC%9C%A0…%2B…`) | Tomcat이 디코딩한 값을 `@RequestParam`으로 받는다 | `frontend/src/shared/api/client.ts` |
| 비밀번호 | BCrypt 단방향 해시(복원 불가). UTF-8 72바이트 제한을 검사한다 | 로그인 때 해시끼리 비교 | `AccountInputs`, `AuthenticationConfig` |
| JWT | 헤더·내용을 Base64URL로 인코딩하고 HMAC으로 서명 | 서명 검증 후 디코딩(`JwtDecoder`) | `auth/token/JwtConfig`, `AccessTokenIssuer` |
| 갱신·재설정 토큰 | 256비트 난수 → URL 안전 Base64 | DB에는 SHA-256 해시(hex)만 저장하고, 받은 토큰을 해시해 대조 | `auth/service/OpaqueTokens` |

시연: 한글·이모지가 들어간 레시피를 등록하고, 상세 응답과 DB에서 같은 글자가 나오는지 보여준다.

## 5. SOP와 CORS 시연

- **설정:** `SecurityConfig.corsConfigurationSource()`에서 `/api/**`에 허용 출처·메서드·헤더를 설정한다. 노출 헤더는 `X-Request-Id`, 자격 증명은 허용, 프리플라이트 캐시는 1시간이다. 이 설정을 Security 필터 체인 안의 `CorsFilter`가 적용하므로, 인증보다 먼저 프리플라이트(OPTIONS)에 답한다.
- **기본값은 꺼짐:** 허용 출처(`KOKTELO_CORS_ALLOWED_ORIGINS`)가 비어 있으면 아무 출처도 허용하지 않는다. 이때는 SOP가 교차 출처 응답을 막는다.
- **시연 순서:**
  1. 백엔드: `.env`에 `KOKTELO_CORS_ALLOWED_ORIGINS=http://127.0.0.1:3200`을 넣고 다시 켠다.
  2. 프론트: `npm run dev:cors`로 켠다. API 주소가 프록시 대신 `http://127.0.0.1:8080`이 된다.
  3. 개발자 도구 Network 탭에서 `OPTIONS /api/v1/...`의 `Access-Control-Allow-Origin: http://127.0.0.1:3200`과, 이어지는 실제 요청을 보여준다.
  4. 허용 출처를 지우고 다시 켜면 브라우저 콘솔에 CORS 오류가 나는 것도 보여준다.
- **배포에서는:** Vercel이 한 도메인으로 묶으므로 허용 출처를 비워 둔다(1장).

## 6. 보안

- **인증:** 로그인하면 짧은 수명의 액세스 토큰(JWT)을 발급한다. 갱신 토큰은 HttpOnly · Secure · SameSite=Strict 쿠키로 보내고, DB에는 해시만 저장한다. 토큰을 재사용하면 해당 토큰 계열을 모두 폐기한다(`RefreshTokenService`).
- **세션 없음:** `SessionCreationPolicy.STATELESS`. 쿠키 기반 세션이 없으므로 CSRF 토큰은 끄고, 대신 가입·로그인·갱신 요청의 `Origin`을 허용 목록으로 검사한다(`AuthOriginGuard`).
- **인가:** 경로별 권한(`SecurityConfig`)으로 일반·관리자·마스터를 나눈다. 정지·차단 계정은 로그인 단계에서 막고, 남은 정지 기간을 안내한다(`SuspensionNotice`).
- **비밀값:** DB·JWT·AI 키는 환경변수로만 받고 코드와 로그에 남기지 않는다. 로컬은 `.env`(git 제외), 배포는 Vercel 환경변수를 쓴다.

## 7. 인터셉터와 예외 처리

- **빈 등록:** `ApiHandlerLogInterceptor`는 `@Component`(스프링 컨테이너가 생성)다. `WebMvcConfig`가 생성자로 주입받아 `/api/**`에 등록한다.
- **`preHandle`(컨트롤러 전):** 시작 시각을 요청 속성에 둔다.
- **`afterCompletion`(응답 후)의 예외 발생 처리:**
  - `exception != null`: `@RestControllerAdvice`도 처리하지 못한 예외다. `event=mvc.failed`로 ERROR를 남기고, 예외 종류만 기록한다.
  - `exception == null`이고 상태가 5xx: advice가 오류 응답으로 바꾼 예외다. `event=mvc.server_error`로 WARN을 남긴다.
  - 그 밖: `event=mvc.handled`로 INFO를 남긴다.
- **`ApiExceptionHandler`(`@RestControllerAdvice`, `ResponseEntityExceptionHandler` 상속):**
  - `ApiException`은 `ErrorCode`의 상태·메시지로 바꾼다.
  - 잘못된 JSON·검증 실패는 400으로 바꾸고 `errors[]`를 붙인다.
  - 로그인 실패는 401, 계정 정지는 403(`ACCOUNT_SUSPENDED`, 남은 일수 포함)이다.
  - 예상하지 못한 예외는 500을 돌려주고, 내부 메시지는 응답에 넣지 않는다.

## 8. AOP

- **조인 포인트(Join Point):** 어드바이스를 끼울 수 있는 실행 지점이다. 여기서는 서비스 메서드 실행이다.
- **포인트컷(Pointcut):** 그중 어디에 적용할지 고르는 식이다.
  `execution(public * com.koktelo..service..*(..)) && @within(org.springframework.stereotype.Service)`
  → `service` 패키지 안의 `@Service` 빈의 public 메서드
- **어드바이스 다섯 종류**(`common/logging/ServiceLoggingAspect`):

| 어드바이스 | 언제 | 하는 일 |
|---|---|---|
| `@Around` | 메서드 전후를 감쌈(`proceed()`) | 실행 시간을 잰다. 1초 이상이면 `event=service.slow` WARN |
| `@Before` (비포 어드바이스) | 실행 전 | `event=service.started` |
| `@AfterReturning` | 정상 반환 후 | `event=service.returned` |
| `@AfterThrowing` (예외 발생 처리) | 예외가 났을 때 | `event=service.failed type=예외 종류`. 예외는 바꾸지 않고 그대로 던진다 |
| `@After` (애프터 어드바이스) | 정상이든 예외든 끝난 뒤 | `event=service.finished` |

- **실행 순서:** `@Around` 시작 → `@Before` → (트랜잭션 시작 → 메서드 → 커밋/롤백) → `@AfterReturning` 또는 `@AfterThrowing` → `@After` → `@Around` 끝
- **트랜잭션과의 순서:** 로깅 애스펙트의 순서를 `LOWEST_PRECEDENCE - 100`으로 두어 트랜잭션 어드바이스보다 **바깥**에서 감싼다. 그래서 커밋할 때 난 예외도 실패로 기록된다. `HIGHEST_PRECEDENCE`로 두면 Spring 내부 인터셉터보다 먼저 실행되어 모든 호출이 실패했다(2026-12-02 장애, 회귀 테스트 `ServiceLoggingAspectTest`).
- **개인정보:** 인자와 반환값은 기록하지 않는다. 메서드 이름과 요청 ID만 남긴다.

## 9. 트랜잭션

- 33개 클래스(서비스 24개 포함)에서 `@Transactional`을 쓴다. 조회만 하는 메서드는 `readOnly = true`(24곳)로 둔다.
- **롤백:** 서비스에서 `ApiException`(런타임 예외)이 나면 글·레시피·재료 줄 저장이 한 트랜잭션으로 함께 롤백된다(`PostCommandService`).
- **전파:** `RefreshTokenService`의 토큰 회전은 `Propagation.MANDATORY`다. 바깥 트랜잭션 안에서만 실행되게 강제한다.
- **커밋 뒤 작업:** AI 작업(도수 계산·욕설 검열·문의 답변)은 `@TransactionalEventListener(phase = AFTER_COMMIT)`과 `@Async`로 **커밋이 끝난 뒤** 별도 스레드에서 실행한다. 롤백된 글로 AI를 부르지 않고, AI가 느려도 저장 응답이 늦어지지 않는다. 실패하면 DB 임대 방식으로 최대 3번까지 다시 시도한다.

## 10. 로깅

로그는 `key=value` 구조로 남기고, 줄마다 요청 ID(MDC)를 붙인다.

```
2026-12-05T17:02:31.120+09:00 INFO  [9f1c…] RequestTraceFilter - event=http.request method=POST path=/api/v1/posts status=201 durationMs=84
2026-12-05T17:02:31.118+09:00 INFO  [9f1c…] ApiHandlerLogInterceptor - event=mvc.handled handler=PostController#create pattern=/api/v1/posts status=201 durationMs=79
2026-12-05T17:02:41.903+09:00 INFO  [] CensorWorker - censor_complete postId=3 attempt=1 masked=true saved=true elapsedMs=10512
```

필터(요청 전체), 인터셉터(컨트롤러), AOP(서비스), 작업자(AI)가 각 단계를 맡는다. 비밀번호·토큰·글 내용·검색어는 남기지 않는다.

## 11. 시연 체크리스트

1. 레시피 글 등록: 응답 헤더의 `X-Request-Id`와 서버 로그의 `[요청 ID]`를 맞춰 본다(필터 → 인터셉터 → AOP 순서).
2. 한글·이모지 제목: 응답과 DB에서 같은 글자가 나오는지(인코딩).
3. 제목을 비우고 등록: 400 `errors[]`(검증 → advice), 인터셉터 로그의 status=400.
4. 정지 계정으로 로그인: 403과 남은 일수(보안 → advice).
5. 욕설이 든 레시피: 몇 초 뒤 `*`로 가려짐(커밋 뒤 AI 작업, 트랜잭션 이벤트).
6. CORS: `npm run dev:cors`로 프리플라이트 확인, 허용 출처를 지우면 차단됨(5장).
7. 배포: Vercel 도메인의 `/api/v1/health`(같은 출처, CORS 없음).
