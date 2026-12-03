# ADR-002 — 로그인 상태를 JWT(액세스) + DB 갱신 토큰으로 바꾼다

- 날짜: 2026-12-04
- 상태: 채택. ADR-001의 "서버 메모리 세션"과 "쿠키 CSRF" 항목을 대체한다.
- 결정한 사람: 사용자(프론트가 JWT 계약으로 바뀐 것을 확인한 뒤 "JWT로 전환"을 선택)

## 맥락

- 프론트가 JWT 계약으로 전환됐다(커밋 b1e3b85, API-CONTRACT CHANGE_REQUEST 2026-12-03).
- 배포 대상인 Vercel 컨테이너는 상태 없는 인스턴스를 자동으로 늘리고 줄인다.

## 결정

- 액세스 토큰은 HS256 JWT(15분)이고 `Authorization: Bearer`로 받는다. 검증은 Spring Security OAuth2 Resource Server가 한다.
- 갱신 토큰은 불투명 랜덤 값(14일)이고 `refresh_tokens` 테이블에 SHA-256 해시로 저장한다. 갱신할 때마다 회전하고, 재사용을 탐지하면 해당 계열을 폐기한다.
- 서버 세션을 쓰지 않는다(STATELESS). CSRF를 끄고, 쿠키를 쓰는 네 인증 요청만 Origin을 검사한다.
- 요청마다 사용자를 PK로 조회해 정지 상태와 역할을 바로 반영한다.

## 결과

- 서버를 재시작하거나 인스턴스가 늘어나도 로그인이 유지된다.
- Flyway V4에 `refresh_tokens`를 추가한다. `GET /auth/csrf`와 `CSRF_INVALID`는 삭제한다.
- 새 환경변수가 필요하다: `KOKTELO_JWT_SECRET`(필수), `KOKTELO_WEB_ORIGINS`, 수명 · 쿠키 설정. `SESSION_*` 변수는 삭제한다.
- 비교와 세부 정책은 `docs/1-pager-002-jwt-auth.md`에 있다.
