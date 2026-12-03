# ADR-001 · 이전 설계의 백엔드 기술 선택을 그대로 쓴다

2026-12-02 · 상태: 일부 대체됨 · 결정: 사용자

> 2026-12-04: "로그인 상태"와 "CSRF" 항목은 ADR-002(JWT)로 대체됐다. Flyway · BCrypt는 그대로 유효하다.

## 결정
`page_disign/`에 기록된 이전 설계의 다음 선택을 메인 백엔드에 그대로 적용한다.

| 항목 | 선택 | 이전 설계 근거 |
|---|---|---|
| 스키마 관리 | Flyway(`db/migration/V<n>__<설명>.sql`), JPA `ddl-auto=validate`. 적용된 마이그레이션 파일은 고치지 않고 새 버전을 추가한다 | `page_disign/docs/DECISIONS.md` ADR-011, `docs/ARCHITECTURE.md` §4, `AGENTS.md` §2 |
| 비밀번호 저장 | BCrypt. `DelegatingPasswordEncoder`가 `{bcrypt}` 접두사를 붙여 저장한다. 최소 8자 | ADR-004 → ADR-011, `docs/ARCHITECTURE.md` §8, `docs/DATABASE.md` §1 |
| 로그인 상태 | Spring Security 서버 세션(JSESSIONID). 서버 메모리에 저장해서 재시작하면 다시 로그인해야 한다. JWT는 쓰지 않는다 | ADR-004 → ADR-011, `docs/ARCHITECTURE.md` §8 |
| CSRF | `CookieCsrfTokenRepository`(`XSRF-TOKEN` 쿠키 → `X-XSRF-TOKEN` 헤더) | `docs/ARCHITECTURE.md` §8, 현재 `frontend/API-CONTRACT.md`와 같다 |

## 이전 설계와 다르게 하는 부분
현재 기준 문서(`frontend/API-CONTRACT.md`, `types.ts`)가 우선이다.
- 역할: member · admin · master (이전 설계의 member · expert · moderator · admin 대신)
- 사용자 필드: email · nickname · role · status · suspended_until (이전 설계의 handle · display_name · theme_pref 등 대신)
- 테이블은 `koktelo` 스키마에 두고 RLS를 켠다(Supabase 사용, 1-pager-001)

## 결과
- 구현: `common/security/SecurityConfig`, `auth/security/AuthenticationConfig`, `db/migration/V3__users_and_password_reset.sql`
- 알려진 한계: 메모리 세션이라 서버 재시작이나 여러 대 배포 시 로그인이 풀린다. 필요해지면 spring-session-jdbc로 바꾸는 새 결정을 남긴다.
- 로그인 실패 횟수 제한은 이전 설계에 없어 이번에 넣지 않았다.
