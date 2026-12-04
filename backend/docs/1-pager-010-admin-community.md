# 1-Pager 010 — 관리자 1단계: 권한 규칙 · 글 숨김 · 신고 처리 · 게시판 설정

- 작성일: 2026-12-04
- 상태: 진행(사용자 "빌드 끝났어", 다음 작업 = 관리자, 2026-12-04)
- 근거: 계약 ADMIN_STATS_AND_MODERATION(`/admin/posts` · `/admin/reports` · `/admin/boards`, current_admin_scope), `Admin.tsx`, `types.ts`(`ManagedPost` · `Report` · `ManagedBoard`), V5 `posts` · `reports` · `boards`
- 관리자 단계 나눔: **1단계(이 문서)** 커뮤니티 운영 → 2단계 사용자 상태 · 권한(`/admin/users`, V8) → 3단계 관리자 고객 지원(문의 목록 · 운영팀 답변 · 상태) → 4단계 민원 통계(AI 그룹화)

## 1. 범위

| 경로 | 권한 | 응답 |
|---|---|---|
| `GET /admin/posts?q&page&size` | ADMIN | `Page<ManagedPost>`(= PostSummary + `hidden`), 숨김 글 포함 · 삭제 글 제외, 최신순, q는 제목 검색 |
| `PATCH /admin/posts/:id` `{ hidden }` | ADMIN | 204. 숨기면 연결된 유저 도감도 함께 사라진다(공개 여부는 글을 따름, 1-Pager 003) |
| `GET /admin/reports?state&page&size` | ADMIN | `Page<Report>`(`id, postId, postTitle, reason, createdAt, state`), 최신순 |
| `PATCH /admin/reports/:id` `{ state }` | ADMIN | 204. `open` · `dismissed` · `actioned` |
| `GET /admin/boards` | ADMIN | `ManagedBoard[]`(정렬 순서) |
| `PATCH /admin/boards/:key` `{ name, description, enabled }` | ADMIN | 204 |

- **권한 규칙(전체 관리자 경로):** `/api/v1/admin/**`는 `admin` · `master`만, `PATCH /api/v1/admin/users/*/role`은 `master`만. 비로그인 401, 일반 사용자 403(JSON). 사용자를 요청마다 다시 읽으므로 권한 회수는 바로 반영된다(ADR-002).

## 2. 선택지

### A. 권한 판정 위치

| | A1. SecurityConfig URL 규칙 한 곳 | A2. 메서드마다 `@PreAuthorize` |
|---|---|---|
| 빠뜨릴 위험 | 새 관리자 컨트롤러도 경로만 맞으면 자동으로 막힌다. | 메서드마다 붙여야 하고 빠뜨리면 열린다. |
| 읽기 | 규칙이 한눈에 보인다. | 코드 곳곳에 흩어진다. |

**선택: A1.**

### B. 신고를 "조치(actioned)"로 바꿀 때 글

| | B1. 글도 함께 숨긴다 | B2. 상태만 바꾼다(숨김은 게시물 탭에서 따로) |
|---|---|---|
| 운영 흐름 | 버튼 한 번으로 끝난다. 화면도 신고 처리 뒤 게시물 목록을 다시 읽는다(`invalidate('/admin/posts', '/posts')`). | 두 번 눌러야 하고, 조치했는데 글이 남는 실수가 생긴다. |
| 되돌리기 | 게시물 탭에서 공개 복원 가능 | - |

**선택: B1.** 같은 트랜잭션에서 신고 상태 · 처리자 · 처리 시각과 글 숨김을 함께 저장한다. `dismissed`는 글을 건드리지 않는다. `open`으로 되돌리면 처리자 · 처리 시각을 비운다(글 숨김은 그대로, 복원은 게시물 탭에서).

## 3. 규칙

- **글 검색:** q는 앞뒤 공백 제거 후 제목 대소문자 무시 부분 일치(`%`, `_`는 문자 그대로, 도감 검색과 같은 `LikePattern`). 100자 이하.
- **삭제 글:** 작성자가 지운 글은 관리자 목록에도 없고, 숨김 변경은 404 `POST_NOT_FOUND`다.
- **신고 목록:** state를 주면 그 상태만. 글이 나중에 삭제돼도 신고와 제목은 남는다.
- **게시판:** 이름 1~40자, 설명 0~160자(앞뒤 공백 제거), 사용 여부. 게시판 키(`recipes` · `questions`)는 바꿀 수 없고 신설 · 삭제는 없다(계약). 없는 키는 404. 끈 게시판에는 새 글을 쓸 수 없다(기존 `BOARD_CLOSED`).
- **없는 대상:** 신고 404 `REPORT_NOT_FOUND`, 글 404 `POST_NOT_FOUND`.

## 4. 검증

- MockMvc: 비로그인 401, 일반 사용자 403, admin · master 200, 응답 모양(ManagedPost 평면 JSON + hidden, Report, ManagedBoard), 입력 검증(hidden 누락, 잘못된 state, 게시판 이름 빈 값 · 41자), 404 전달
- 단위: 신고 조치 → 글 숨김, 기각 → 글 그대로, 없는 신고 404, 게시판 없는 키 404 · 값 정리
- 로컬 PostgreSQL SQL 확인: 신고 목록 · 상태 변경 SQL, 처리자 · 시각 기록과 open 복귀 시 비움
- DB 통합(`KOKTELO_IT_DB_URL`이 있을 때만): 신고 → 조치 → 글 숨김 → 공개 목록 · 도감에서 사라짐 → 관리자 복원
