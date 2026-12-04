# 콕텔로 백엔드

Spring Boot 백엔드 작업 위치다. API 계약은 `../frontend/API-CONTRACT.md`를 따른다.

## 구성

Spring Boot 3.5.16 · Java 21 · Gradle(래퍼 포함) · PostgreSQL(Supabase) · Flyway

```
src/main/java/com/koktelo/
  KokteloApplication.java
  common/
    web/       RequestTraceFilter(서블릿 필터) · ApiHandlerLogInterceptor(MVC 인터셉터) · WebMvcConfig · PageResponse · HealthController
    error/     ErrorCode · ApiException · ProblemDetails · ApiExceptionHandler(@RestControllerAdvice)
    security/  SecurityConfig(JWT Bearer · STATELESS · CORS) · ProblemDetailSecurityHandler(JSON 401/403) · CorsProperties
    logging/   ServiceLoggingAspect(AOP: 포인트컷 + @Before/@AfterReturning/@AfterThrowing/@After)
  auth/
    web/         AuthController(가입 · 로그인 · 갱신 · 로그아웃 · me) · PasswordResetController · AuthOriginGuard · RefreshCookies
    security/    AuthenticationConfig(BCrypt · 인증) · UserJwtAuthenticationConverter(JWT → 사용자, 요청마다 상태 확인) · AuthBearerTokenResolver · AuthenticatedUser
    token/       JwtConfig(HS256 인코더 · 디코더) · JwtProperties · AccessTokenIssuer
    service/     AuthService(가입) · PasswordResetService · PasswordResetMailer(로그 구현)
    bootstrap/   MasterAccountInitializer(환경변수로 최초 마스터 계정)
  user/
    domain/      User · UserRole · UserStatus
    service/     ProfileService · AccountInputs(이메일 · 닉네임 · 비밀번호 규칙)
    web/         MeController (PATCH /api/v1/me/profile)
  community/
    domain/      Board · Post · PostRecipe(+RecipeLine, ElementCollection) · BoardKey
    service/     PostQueryService · PostCommandService · PostInputResolver · CommunityCatalogService(도감 등록 · 요약 동기화)
    web/         PostController (/boards, /posts, /me/posts) · ReactionController (댓글 · 좋아요)
  favorite/
    repository/  FavoriteStore(SQL: ON CONFLICT 멱등 추가, UNION 목록)
    service/     FavoriteService · web/ FavoriteController (/api/v1/me/favorites)
  catalog/
    domain/      엔티티(조회에 필요한 칼럼만 매핑)
    repository/  JPA 리포지토리 · Specification(검색 조건) · LikePattern
    service/     CocktailQueryService · IngredientQueryService · CatalogMetaService · CatalogMapper · InstructionSplitter
    dto/         CatalogDtos (프론트 types.ts와 같은 모양의 record)
    web/         CatalogController · 요청 DTO(검증)
src/main/resources/
  application.yml
  db/migration/  V1__catalog_schema.sql · V2__catalog_seed.sql · V3 · V4 회원 · 토큰, V5~V8 커뮤니티 · 즐겨찾기 · 고객 지원 · 알림 · 조치 내역
```

요청 흐름: 문자 인코딩 필터 → RequestTraceFilter(요청 ID) → Spring Security(CORS · Bearer JWT 검증) → DispatcherServlet → 인터셉터 → 컨트롤러 → 서비스(AOP 로그 · 트랜잭션) → 리포지토리 → Supabase

## 실행

**가장 쉬운 방법:** `backend/.env.example`을 `backend/.env`로 복사해 값을 채운다. 서버가 시작할 때 자동으로 읽는다(`.env`는 git에 올라가지 않음). 아래처럼 PowerShell 환경변수로 넣어도 되며, 같은 이름이면 환경변수가 우선한다.

PowerShell에서 환경변수를 넣고 실행한다. 접속 정보는 Supabase 대시보드의 Connect 화면에서 직접 연결이나 세션 풀러(5432) 값을 쓴다.

```powershell
cd backend
$env:SUPABASE_DB_URL = "jdbc:postgresql://<호스트>:5432/postgres?sslmode=require"
$env:SUPABASE_DB_USER = "<사용자>"
$env:SUPABASE_DB_PASSWORD = "<비밀번호>"
.\gradlew21.bat bootRun
```

- 처음 실행하면 Flyway가 `koktelo` 스키마에 V1~V8을 적용한다. 이후에는 새 버전 파일만 적용한다.
- 확인: `http://localhost:8080/api/v1/health` → `{"status":"ok","db":"up"}`
- 프론트(`npm run dev`, 3200)는 `/api`를 8080으로 넘기므로 따로 CORS 설정이 필요 없다.
- 다른 출처에서 직접 부르는 CORS 시연: `$env:KOKTELO_CORS_ALLOWED_ORIGINS = "http://localhost:3100"`
- 최초 마스터 계정: `$env:KOKTELO_MASTER_EMAIL`, `$env:KOKTELO_MASTER_PASSWORD`(8자 이상)를 넣고 실행하면 계정이 없을 때 한 번 만든다. 닉네임은 `KOKTELO_MASTER_NICKNAME`(기본 "마스터").
- 비밀번호 재설정 링크 확인(개발용): `$env:KOKTELO_PASSWORD_RESET_LOG_LINK = "true"`면 링크를 서버 로그에 남긴다. 토큰이 들어 있으므로 운영에서는 켜지 않는다. 실제 메일 발송은 아직 없다.
- **JWT 서명 키(필수):** `$env:KOKTELO_JWT_SECRET`에 32바이트 이상의 임의 문자열을 넣는다. 없거나 짧으면 서버가 시작되지 않는다. 생성 예: `[Convert]::ToBase64String((1..48 | % { Get-Random -Max 256 }))`
- 로그인은 액세스 JWT(15분) + 갱신 쿠키(14일) 방식이다(ADR-002). 서버를 재시작해도 로그인이 유지된다.
- 갱신 쿠키는 Secure다. Chrome · Edge · Firefox는 `127.0.0.1` · `localhost`의 http에서도 받는다. 다른 브라우저나 주소로 개발해 쿠키가 저장되지 않으면 `$env:KOKTELO_REFRESH_COOKIE_SECURE = "false"`(개발에서만).
- 서비스 AOP 로그(시작 · 반환 · 종료)를 보려면 `$env:LOGGING_LEVEL_COM_KOKTELO_COMMON_LOGGING = "debug"`. 실패 로그는 기본으로 남는다.

## 빌드 · 테스트

```powershell
.\gradlew21.bat build
```

- `gradlew21.bat`은 PC에 설치된 JDK 21을 찾아 이 실행에서만 `JAVA_HOME`으로 쓴 뒤 `gradlew.bat`를 호출한다. PC의 기본 Java가 26처럼 Gradle 8.14가 지원하지 않는 버전이어도 빌드할 수 있다.
- JDK 21이 없으면 `winget install EclipseAdoptium.Temurin.21.JDK`로 설치한다. 다른 위치의 JDK를 쓰려면 `$env:KOKTELO_JAVA21_HOME`에 폴더를 넣는다.

- 웹 계층 테스트(MockMvc)는 DB 없이 실행된다.
- `CatalogDatabaseIT` · `AuthDatabaseIT`는 `KOKTELO_IT_DB_URL`, `KOKTELO_IT_DB_USER`, `KOKTELO_IT_DB_PASSWORD`가 있을 때만 실행된다. 이 DB에도 Flyway가 적용되므로 운영 DB가 아닌 테스트 전용 DB를 넣는다.

## API (현재 구현)

| 경로 | 권한 | 설명 |
|---|---|---|
| GET /api/v1/health | 공개 | 서버 · DB 상태 |
| GET /api/v1/meta/filters | 공개 | 칵테일 분류 10 · 재료 분류 9 |
| GET /api/v1/cocktails | 공개 | source · q(이름 · 재료) · category · abvMin/Max/MinExclusive/MaxExclusive · page · size |
| GET /api/v1/cocktails/{slug} | 공개 | 상세(재료 · 계량 · 조주법 단계) |
| GET /api/v1/ingredients | 공개 | q · category · page · size |
| GET /api/v1/ingredients/{slug} | 공개 | 재료 상세 |
| GET /api/v1/me/favorites | Bearer | 즐겨찾기 목록(공식 칵테일 · 유저 레시피 최신순 혼합) |
| PUT · DELETE /api/v1/me/favorites/{slug} | Bearer | 공식 칵테일 즐겨찾기 설정 · 해제(멱등, 204). 없는 slug 404 |
| GET /api/v1/boards | 공개 | 게시판 목록(닫힌 게시판은 enabled=false) |
| GET /api/v1/posts | 공개 | 글 목록(board · sort=latest/popular · page · size) |
| GET /api/v1/posts/{id} | 공개 | 글 상세 + 레시피. Bearer가 있으면 likedByMe · isRecipeFavorite · canEdit · canRegister 계산 |
| POST /api/v1/posts | Bearer | 글 작성(201 { id }). 레시피 게시판은 recipe 필수, 질문 게시판은 금지 |
| PATCH · DELETE /api/v1/posts/{id} | 작성자 | 수정(200 { id}, 게시판 변경 불가) · 소프트 삭제(204) |
| PUT /api/v1/posts/{id}/catalog | 작성자 | 유저 레시피 도감 등록(204, 중복 409) |
| GET /api/v1/me/posts | Bearer | 내 글 목록 |
| GET /api/v1/posts/{id}/comments | 공개 | 댓글 목록(최신순) |
| POST /api/v1/posts/{id}/comments | Bearer | 댓글 작성(201 { id }), 다른 사람 글이면 글쓴이에게 알림 |
| PUT · DELETE /api/v1/posts/{id}/like | Bearer | 좋아요 설정 · 해제(멱등, 204, 개수는 SQL로 원자적 증감) |
| PUT · DELETE /api/v1/me/favorites/recipes/{postId} | Bearer | 유저 레시피 즐겨찾기(멱등, 204). 레시피 없는 글 400 |
| POST /api/v1/auth/signup | 공개 · Origin | 가입 후 바로 로그인. AuthResponse { accessToken, user } + 갱신 쿠키 |
| POST /api/v1/auth/login | 공개 · Origin | AuthResponse + 갱신 쿠키. 실패 401 INVALID_CREDENTIALS, 정지 계정 403 ACCOUNT_SUSPENDED |
| POST /api/v1/auth/refresh | 갱신 쿠키 · Origin | 새 AuthResponse + 쿠키 교체. 쿠키 없음 · 만료 · 폐기 · 재사용 탐지 401 SESSION_EXPIRED |
| POST /api/v1/auth/logout | 갱신 쿠키 · Origin | 갱신 토큰 계열 폐기 + 쿠키 삭제. 쿠키가 없어도 204 |
| GET /api/v1/auth/me | Bearer | 내 정보. 토큰 없음 · 만료 · 위조 401 |
| PATCH /api/v1/me/profile | 로그인 | 닉네임 변경 |
| POST /api/v1/auth/password-reset-requests | 공개 | 재설정 요청(가입 여부와 관계없이 204) |
| POST /api/v1/auth/password-resets | 공개 | 토큰으로 비밀번호 변경(204), 만료 · 사용된 토큰은 400. 성공하면 모든 기기 로그아웃 |

오류는 모두 `application/problem+json`으로 `{status, title, detail, code, errors}`를 보낸다. code 목록은 `common/error/ErrorCode.java`에 있다.

## 데이터

- `V1__catalog_schema.sql` · Supabase `koktelo` 스키마의 도감 테이블. 모든 테이블에 RLS가 켜져 있다.
- `V5__community.sql` ~ `V8__moderation_actions.sql` · 커뮤니티(게시판 2개 시드 · 글 · 레시피 · 댓글 · 좋아요 · 신고 · 업로드), 즐겨찾기, 고객 지원 · AI 답변 · 의견 그룹 · 알림, 관리자 조치 내역. 유저 레시피는 `cocktails.recipe_post_id`로 도감에 연결한다. 테이블만 있고 API는 기능별로 구현한다(`docs/1-pager-003-remaining-schema.md`, ERD는 `docs/erd/erd.png`).
- `V4__refresh_tokens.sql` · 갱신 토큰(해시만 저장, family로 회전 추적, RLS 사용).
- `V3__users_and_password_reset.sql` · 회원(`users`)과 비밀번호 재설정 토큰(`password_reset_tokens`). 이메일 유일 · 소문자 제약, 닉네임 대소문자 무시 유일, RLS 사용.
- `V2__catalog_seed.sql` · 칵테일 597, 재료 330, 재료 분류 9, 칵테일 분류 10, 재료 연결 2,382행. 정리 기준은 `tools/seedconv/curation.py`에 있다. 변환기로 생성한 파일이라 직접 수정하지 않는다.

## 도감 시드 다시 만들기

```powershell
cd backend
python tools\seedconv\convert.py <KokteloV2 경로>\backend\src\main\resources\db\seed\R__seed_cocktails.sql src\main\resources\db\migration\V2__catalog_seed.sql
python -m unittest discover -s tools\seedconv
```

건수, 참조, slug 검증에 하나라도 실패하면 출력 파일을 쓰지 않는다. V2가 이미 DB에 적용된 뒤에는 V2를 덮어쓰지 말고, 새 버전 마이그레이션으로 고친다.

## 한국어 재료 데이터
`data/ko/ingredients.ko.json`에 재료 330개의 한국어 설명과 도수가 있다. 변환기는 이 파일을 읽어 재료 설명을 넣고, 칵테일 도수를 추정한다(`tools/seedconv/abv.py`). 설명이나 도수를 고칠 때는 이 파일을 고친 뒤 변환기를 다시 실행한다.

## 재료 원문 수집 (TheCocktailDB)

```powershell
cd backend
python tools\thecocktaildb\fetch_ingredients.py
```

`data/thecocktaildb/ingredients-to-fetch.json`의 재료 330개를 조회해서 `data/thecocktaildb/ingredients.raw.json`에 저장한다. 3~5분 걸리고, 중간에 끊기면 다시 실행해 이어서 받는다.

## Supabase 연결 원칙
- 접속 정보는 환경변수로만 넣는다. 저장소, 문서, 로그에 남기지 않는다.
- Flyway와 JPA는 직접 연결이나 세션 풀러(5432)를 쓴다.
- `koktelo` 스키마는 Supabase Data API 노출 목록에 추가하지 않는다.

## 데이터 출처
Recipe data and imagery: TheCocktailDB (https://www.thecocktaildb.com/). 개발 키 `1`은 개발·교육용이다. 공개 운영 전에 이용 조건을 다시 확인한다.
