# 1-Pager 011 — 관리자 2단계: 사용자 정지 · 권한 · 조치 내역

- 작성일: 2026-12-04
- 상태: 진행(사용자 "빌드 끝났어", 관리자 2단계, 2026-12-04)
- 근거: 계약 `/admin/users` · `/moderation` · `/moderation-history` · `/role`, `Admin.tsx`의 `AdminUsers` · `UserRow`, `types.ts`(`ManagedUser` · `ModerationAction`), V3 `users`(status · suspended_until), V8 `moderation_actions`, ADR-002(요청마다 사용자 재조회)

## 1. 범위

| 경로 | 권한 | 응답 |
|---|---|---|
| `GET /admin/users?q&role&page&size` | ADMIN | `Page<ManagedUser>`(= Me + `status`, `suspendedUntil`), 최근 가입순. q는 닉네임 · 이메일 부분 일치, role=`member`(일반) · `staff`(admin + master) · 없음(전체) |
| `PATCH /admin/users/:id/moderation` `{ status, reason, suspendedUntil }` | ADMIN | 204. 조치 내역 1건 저장 |
| `GET /admin/users/:id/moderation-history` | ADMIN | `ModerationAction[]`(최신순) |
| `PATCH /admin/users/:id/role` `{ role }` | MASTER(1-Pager 010 경로 규칙) | 204. `member` ↔ `admin` |

## 2. 선택지

### A. 누가 누구를 조치할 수 있나

| | A1. 위계: 마스터 > 관리자 > 일반 | A2. 관리자면 누구나(마스터 제외) |
|---|---|---|
| 관리자끼리 | 관리자는 일반 사용자만 정지할 수 있다. 관리자 정지는 마스터만. | 관리자가 다른 관리자를 정지할 수 있어 권한 다툼이 생긴다. |
| 화면 | `UserRow`는 일반 사용자만 조치 폼을 보여 준다. | 화면과 서버 규칙이 어긋난다. |

**선택: A1.** 공통으로 자기 자신과 마스터 계정은 바꿀 수 없다(403 `MODERATION_NOT_ALLOWED`).

### B. 정지 직후 로그인 상태

| | B1. 갱신 토큰 전부 폐기 + 요청마다 상태 확인 | B2. 상태만 바꿈 |
|---|---|---|
| 효과 | 다음 API 요청부터 401(이미 있는 액세스 JWT도 서버가 사용자를 다시 읽어 막음), 갱신도 불가 → 바로 로그아웃 | 액세스 JWT는 이미 요청마다 막히지만, 기간 정지가 풀린 뒤 옛 갱신 쿠키로 다시 들어온다. |

**선택: B1.** 정지 · 영구 정지 때 해당 사용자의 갱신 토큰을 같은 트랜잭션에서 모두 폐기한다(비밀번호 재설정과 같은 방식).

## 3. 규칙

- **상태 변경:** `suspended`는 지금보다 미래인 `suspendedUntil`이 필요하다(아니면 400 `SUSPEND_UNTIL_INVALID`). `banned` · `active`는 `suspendedUntil`을 무시하고 비운다. 같은 상태로 다시 보내도 내역을 남긴다(정지 기간 연장 등).
- **사유:** 앞뒤 공백 제거 1~240자(V8 CHECK).
- **내역 action 표시:** 화면이 `action`을 그대로 보여 주므로 한국어 문구로 돌려준다 — "임시 정지(2026-12-10 18:00 KST까지)", "영구 정지", "정지 해제", "일반 관리자 권한 부여", "관리자 권한 회수". DB에는 코드(`suspend` · `ban` · `restore` · `grant_admin` · `revoke_admin`)로 저장한다.
- **권한 변경:** `member` · `admin`만 받는다. 같은 역할이면 아무것도 바꾸지 않고 204. 바꾸면 내역에 자동 사유("마스터가 일반 관리자 권한을 부여함" / "…회수함")를 남긴다. 권한은 다음 요청부터 바로 반영된다(ADR-002).
- **검색:** q는 앞뒤 공백 제거, 대소문자 무시, `%` · `_`는 글자 그대로(LikePattern), 100자 이하.
- **없는 사용자:** 404 `USER_NOT_FOUND`.

## 4. 검증

- MockMvc: 일반 사용자 403, 관리자의 role 변경 403 · 마스터 204, 응답 모양(ManagedUser · ModerationAction), 입력 검증(status · reason · role · role 필터)
- 단위: 위계(관리자 → 관리자 403, 마스터 → 관리자 허용, 자기 자신 · 마스터 대상 403), 정지 기한 과거 400, 정지 시 갱신 토큰 폐기 · 해제 시 폐기 안 함, 같은 역할 no-op, 내역 문구
- 로컬 PostgreSQL SQL 확인: 내역 저장(정지는 기한 필수 CHECK) · 최신순 조회
- DB 통합(`KOKTELO_IT_DB_URL`이 있을 때만): 정지 → 로그인 차단 상태 · 갱신 토큰 폐기 → 해제 → 내역 2건
