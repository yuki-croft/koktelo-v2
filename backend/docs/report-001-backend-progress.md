# 백엔드 진행 보고서 001 — 도감 데이터 · 서버 골격 · 인증

- 작성일: 2026-12-02
- 브랜치: `test` (기준: `main` f513a4b "프론트엔드 초안")
- 범위: `main`에 없던 `backend/` 전체, 그리고 프론트 · 루트 문서의 관련 수정

## 1. 요약

| 항목 | 상태 |
|---|---|
| 백엔드 프로젝트 | Spring Boot 3.5.16 · Java 21 · Gradle 래퍼. `backend/`에 새로 만들었다(백엔드 옵션 B). |
| DB | Supabase PostgreSQL 17. `koktelo` 스키마이고 Flyway V1~V3이 적용됐다. 모든 테이블에 RLS를 켰다. |
| 도감 데이터 | 칵테일 597, 재료 330(한국어 설명 · 도수 포함). 칵테일 도수는 추정값이다. |
| 도감 조회 API | 6개를 구현해 프론트와 연결했고, 실데이터로 확인했다. |
| 인증 API | 7개를 구현했다. 가입 · 로그인 · 로그아웃 · 재로그인은 실제 DB와 화면에서 확인했다. |
| 테스트 | 57개 중 49개 통과, 8개 건너뜀(DB 통합 테스트는 환경변수가 있을 때만 실행). PC에서 `gradlew21.bat build`가 성공했다. |

## 2. 추가된 동작

### 2.1 도감 조회 (공개)

| 경로 | 동작 |
|---|---|
| `GET /api/v1/health` | 서버와 DB 상태 `{"status":"ok","db":"up"}` |
| `GET /api/v1/meta/filters` | 칵테일 분류 10 · 재료 분류 9 |
| `GET /api/v1/cocktails` | 이름 · 재료 검색(`q`), 분류, 도수 범위, 출처, 페이지 |
| `GET /api/v1/cocktails/{slug}` | 상세(재료 · 계량 · 조주법 단계) |
| `GET /api/v1/ingredients` | 재료 검색 · 분류 · 페이지 |
| `GET /api/v1/ingredients/{slug}` | 재료 상세 |

- 목록 응답은 `{items, page, size, totalElements, totalPages}` 형태다.
- 검색어에 들어간 `%` · `_`는 특수문자가 아닌 일반 글자로 처리한다(LIKE 이스케이프).
- 칵테일 도수는 재료 도수 × 계량으로 계산하고, 희석은 반영하지 않는다. 응답의 `abvEstimated: true`를 보고 화면에 "추정 N%"로 표시한다.

### 2.2 인증 · 계정

| 경로 | 권한 | 동작 |
|---|---|---|
| `GET /api/v1/auth/csrf` | 공개 | `XSRF-TOKEN` 쿠키를 발급한다(204). |
| `POST /api/v1/auth/signup` | 공개 | 가입하면 바로 로그인 세션이 생기고 Me를 돌려준다. |
| `POST /api/v1/auth/login` | 공개 | 로그인에 성공하면 Me를 돌려준다. 세션 ID를 새로 바꾼다(세션 고정 공격 방지). |
| `POST /api/v1/auth/logout` | 로그인 | 세션을 끝낸다(204). |
| `GET /api/v1/auth/me` | 로그인 | 내 정보. 로그인하지 않았으면 401이다. |
| `PATCH /api/v1/me/profile` | 로그인 | 닉네임을 변경한다. |
| `POST /api/v1/auth/password-reset-requests` | 공개 | 가입 여부와 관계없이 204를 돌려준다(가입 여부 노출 방지). |
| `POST /api/v1/auth/password-resets` | 공개 | 토큰으로 비밀번호를 바꾼다. 토큰은 30분 동안 한 번만 쓸 수 있다. |

**입력 규칙**
- 이메일: 앞뒤 공백을 지우고 소문자로 저장한다. 같은 이메일은 DB 유일 제약과 서버 확인으로 두 번 막는다(409 `EMAIL_TAKEN`).
- 닉네임: 한글 · 영문 · 숫자 · 밑줄 2~20자. 대소문자를 무시하고 중복을 막는다(409 `NICKNAME_TAKEN`). NFD 한글(macOS 입력)은 NFC로 합쳐서 저장한다.
- 비밀번호: 8자 이상, UTF-8 기준 72바이트 이하. BCrypt가 처리할 수 있는 길이가 72바이트까지라서 정한 상한이다.

**동작 방식**
- 로그인 실패는 없는 이메일과 틀린 비밀번호를 구분하지 않고 같은 401 `INVALID_CREDENTIALS`로 응답한다.
- 정지 · 차단된 계정은 403 `ACCOUNT_SUSPENDED`다. 정지 기간이 지나면 다시 로그인할 수 있다.
- 최초 마스터 계정은 환경변수 `KOKTELO_MASTER_EMAIL` · `KOKTELO_MASTER_PASSWORD`가 있을 때, 해당 계정이 없으면 한 번만 만든다.
- 재설정 메일은 아직 실제로 보내지 않는다. `KOKTELO_PASSWORD_RESET_LOG_LINK=true`일 때만 링크를 서버 로그에 남긴다(개발용).

### 2.3 공통

- **오류 응답:** 모두 `application/problem+json` 형식의 `{type, title, status, detail, instance, code, errors}`다. 보안 오류(401 · 403)도 같은 형식이다.
- **오류 code:**
  - 기존: `VALIDATION_FAILED`, `UNAUTHORIZED`, `FORBIDDEN`, `CSRF_INVALID`, `NOT_FOUND`, `INTERNAL_ERROR` 등
  - 추가: `INVALID_CREDENTIALS`, `ACCOUNT_SUSPENDED`, `EMAIL_TAKEN`, `NICKNAME_TAKEN`, `PASSWORD_TOO_LONG`, `RESET_TOKEN_INVALID`
- **추적 로그:** 요청마다 `X-Request-Id`를 붙이고 로그 줄마다 기록한다. 서블릿 필터(HTTP 요청), MVC 인터셉터(처리한 핸들러), AOP(서비스 시작 · 반환 · 예외 · 종료)가 각각 남긴다. 인자 · 반환값 · 이메일은 개인정보라 로그에 남기지 않는다.
- **CSRF:** 쿠키(`XSRF-TOKEN`)에 담긴 값을 요청 헤더(`X-XSRF-TOKEN`)로 다시 보내는 방식이다.
- **CORS:** 기본은 차단이다. 프론트 개발 서버는 Vite 프록시를 거치므로 CORS 설정이 필요 없다.

## 3. 구성

```
backend/
  build.gradle.kts · settings.gradle.kts · gradlew(.bat) · gradlew21.bat(JDK 21 자동 선택)
  src/main/java/com/koktelo/
    common/   web(필터 · 인터셉터 · 페이지 응답) · error · security · logging(AOP) · config(Clock)
    catalog/  domain · repository(Specification) · service · dto · web
    auth/     web · security(BCrypt · 세션) · service(가입 · 재설정) · domain · repository · bootstrap(마스터 계정)
    user/     domain(User · 역할 · 상태) · repository · service(프로필 · 입력 규칙) · dto · web
  src/main/resources/
    application.yml (접속 정보는 환경변수로만 받는다)
    db/migration/ V1 도감 스키마 · V2 도감 시드 · V3 회원 · 재설정 토큰
  src/test/java/…  단위 · MockMvc · DB 통합 테스트
  tools/seedconv/   MySQL 시드 → V2 SQL 변환기(정리 · 한국어 · 도수 추정, 파이썬 테스트 37개)
  tools/thecocktaildb/  재료 원문 수집 스크립트
  data/ko/ingredients.ko.json  재료 330개 한국어 설명 · 도수
  docs/  1-pager-001(도감 데이터) · adr-001(이어받은 기술 결정) · 이 보고서
```

**DB 스키마 (`koktelo`)**
- 도감: `cocktails`, `ingredients`, `cocktail_ingredients`, `cocktail_categories`, `ingredient_categories`. 칵테일 테이블에 `abv`, `abv_estimated` 칼럼이 있다.
- 회원:
  - `users`: 이메일 유일 · 소문자 제약, `lower(nickname)` 유일 인덱스, 역할 member/admin/master, 상태 active/suspended/banned.
  - `password_reset_tokens`: 토큰 원문이 아닌 SHA-256 해시만 저장한다. 사용자를 삭제하면 함께 삭제된다.
- 모든 테이블에 RLS를 켜고, `anon` · `authenticated` 권한을 회수했다. Supabase Data API도 꺼 두었다.

**기술 결정 (근거 문서)**

| 결정 | 문서 |
|---|---|
| 백엔드 옵션 B, Supabase 직접 연결, RLS 사용 | `docs/1-pager-001-catalog-data.md`, `frontend/API-CONTRACT.md` HANDOFF_LOG |
| Flyway · BCrypt(`{bcrypt}`) · 서버 메모리 세션 · 쿠키 CSRF(이전 설계를 이어받음) | `docs/adr-001-inherited-backend-stack.md` |
| 데이터 정리: 스무디 · 라씨 · 핫초콜릿 · 무알코올 셰이크 31개 제외, 중복 재료 15건 통합 | `tools/seedconv/curation.py` |

## 4. 프론트 · 문서 변경

| 파일 | 변경 |
|---|---|
| `frontend/src/shared/api/types.ts` | `CocktailSummary.abvEstimated` 추가 |
| `frontend/src/shared/text.ts` | `abvText`("추정 N%"), `ABV_ESTIMATE_NOTE` 추가 |
| `frontend/src/features/catalog/Catalog.tsx` | 도수를 추정 표기로 표시 |
| `frontend/API-CONTRACT.md` | HANDOFF_LOG에 도감 · 골격 · 인증 REPORT와 `abvEstimated` 변경 요청 추가 |
| `frontend/package.json` | PC에서 생긴 메타데이터(description · license 등) 그대로. 동작 변화 없음 |
| `README.md` | 백엔드 상태, `backend_stack` 기준 줄 추가 |

## 5. 진행 중 고친 문제

| 문제 | 원인 | 수정 · 재발 방지 |
|---|---|---|
| 모든 서비스 호출이 500 | AOP 순서가 Spring 내부 인터셉터보다 앞이었다 | 순서를 조정하고 회귀 테스트를 추가했다 |
| Gradle이 JDK 26에서 실패 | Gradle 8.14가 JDK 26을 지원하지 않는다 | `gradlew21.bat`이 JDK 21을 찾아 쓴다 |
| 공백이 섞인 이메일 · NFD 닉네임이 400 | 정규화가 형식 검사보다 뒤에 돌았다 | 요청 DTO 생성 시점에 정규화하고 회귀 테스트를 추가했다 |
| 서버 기동 실패 | AOP가 `service` 패키지의 설정 record까지 프록시하려 했다 | 대상을 `@Service`로 한정하고 회귀 테스트를 추가했다 |

## 6. 남은 일 · 알려진 사항

- **확인 필요:** "같은 이메일로 가입이 됐다"는 관찰. 로그에서는 같은 이메일의 가입이 409로 거부됐고, 바로 이어진 성공은 다른 값으로 들어간 가입이었다. `users` 조회 결과로 어떤 주소였는지 확인한 뒤, `+` 별칭이나 점(`.`) 위치가 다른 주소까지 막을지 정책을 정해야 한다.
- 테스트 계정 `abc@admin.kotelo`는 가입할 때 입력한 비밀번호와 지금 입력하는 비밀번호가 달라 로그인할 수 없다. 서버 결함이 아니다(새로 가입한 계정은 재로그인에 성공했다).
- 실제 메일 발송, 로그인 실패 횟수 제한, 세션 영속화(서버 재시작 후에도 로그인 유지)는 아직 없다.
- 다음 기능: 즐겨찾기(`/me/favorites`, `isFavorite`) → 커뮤니티(게시판 · 글) → 문의 → 관리자.
- 공개 운영 전에 TheCocktailDB 데이터 이용 조건을 다시 확인해야 한다.

## 7. 실행 방법

`backend/README.md`의 "실행", "빌드 · 테스트"를 따른다. 접속 정보는 환경변수로만 넣고 저장소에 남기지 않는다.
