# 1-Pager 004 — 즐겨찾기 API

- 작성일: 2026-12-04
- 상태: 진행(사용자 요청 "시작해", 2026-12-04)
- 근거: `frontend/API-CONTRACT.md` AUTH_ACCOUNT_NOTIFICATIONS(`/me/favorites`), `types.ts` FavoriteSummary · CocktailSummary.isFavorite, V6

## 1. 범위

| 경로 | 이번 작업 | 비고 |
|---|---|---|
| `GET /me/favorites` | 구현 | 공식 칵테일과 유저 레시피를 최신순으로 섞어서 페이지 단위로 돌려준다. 유저 레시피 행은 커뮤니티 기능 전까지 비어 있다. |
| `PUT` · `DELETE /me/favorites/:slug` | 구현 | 공식 칵테일만 대상이다(유저 레시피는 아래 경로를 쓴다). 응답은 204. |
| `GET /cocktails` · `/cocktails/:slug`의 `isFavorite` | 구현 | Bearer 토큰이 있을 때만 계산한다. 비로그인이면 false. |
| `PUT` · `DELETE /me/favorites/recipes/:id` | 커뮤니티 기능에서 구현 | 글 공개 · 삭제 규칙과 404 기준을 거기서 함께 정한다. |

## 2. 선택지

### A. 목록 조회(두 테이블을 섞은 최신순 페이지)

| | A1. 네이티브 SQL `UNION ALL` + `LIMIT/OFFSET` + 개수 2회 | A2. 두 테이블을 각각 읽어 메모리에서 합치기 |
|---|---|---|
| 정확성 | DB가 한 번에 정렬하므로 페이지 경계가 정확하다. | 뒤쪽 페이지로 갈수록 두 테이블을 많이 읽어야 한다. |
| 코드 | SQL 하나(JdbcTemplate) | 페이지 계산 로직이 복잡하다. |

**선택: A1.** `(user_id, created_at DESC)` 인덱스(V6)를 쓴다.

### B. 도감의 isFavorite

| | B1. 페이지를 읽은 뒤 그 페이지의 칵테일 ID로 즐겨찾기를 한 번 조회 | B2. Specification에 조인 · 서브쿼리 추가 |
|---|---|---|
| 기존 코드 영향 | 조회 조건은 그대로 두고, 매핑 단계만 바뀐다. | 검색 조건 · 개수 쿼리에 사용자 조건이 섞인다. |
| 쿼리 수 | 로그인 시 +1(최대 100개 ID의 `IN` 조회) | +0 |

**선택: B1.** 검색 조건과 사용자 상태를 분리해 둔다.

## 3. 동작 규칙

- **PUT은 멱등이다.** 이미 즐겨찾기한 칵테일을 다시 PUT해도 204다(`ON CONFLICT DO NOTHING`).
- **DELETE도 멱등이다.** 즐겨찾기하지 않은 칵테일을 DELETE해도 204다.
- **404:** 없는 slug이거나 유저 레시피 slug면 PUT · DELETE 모두 404 `COCKTAIL_NOT_FOUND`다.
- **목록에서 빠지는 유저 레시피:** 삭제되거나 숨겨진 글은 목록에 넣지 않는다. 도감 등록 여부와는 상관없이 즐겨찾기 자체는 유지되고, `catalogSlug`는 공개된 도감 행이 있을 때만 채운다.
- **이미지:** 유저 레시피의 `imageUrl`은 미디어 저장소가 정해질 때까지 null이다.
- **응답 캐시:** 도감 응답에 사용자별 값(`isFavorite`)이 들어가지만 캐시 헤더는 직접 쓰지 않는다. Spring Security 기본값(`no-cache, no-store, max-age=0, must-revalidate`)이 이미 저장을 막는다. 처음에는 `private, no-cache`를 직접 붙였는데, 테스트에서 이 값이 기본값을 덮어써 `no-store`를 잃는 것이 드러나 제거했다(2026-12-04).

## 4. 검증

- MockMvc:
  - 비로그인 401
  - PUT 두 번 → 204 · 204, DELETE 두 번 → 204 · 204
  - 없는 slug · 유저 레시피 slug 404
  - 목록 응답 모양(kind · slug · name · imageUrl)
  - 도감 목록 · 상세의 isFavorite(로그인 / 비로그인), 로그인 응답의 `no-store` 유지
- DB 통합 테스트: 실제 SQL(UNION · ON CONFLICT)로 즐겨찾기 → 목록 → 해제
