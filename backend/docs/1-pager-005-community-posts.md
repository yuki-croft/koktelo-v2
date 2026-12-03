# 1-Pager 005 — 커뮤니티 1단계: 게시판 · 글 · 레시피 · 도감 등록

- 작성일: 2026-12-04
- 상태: 진행(사용자 승인 "그래", 2026-12-04)
- 근거: `frontend/API-CONTRACT.md` COMMUNITY_AND_PUBLISHING, `Community.tsx` · `Post.tsx` · `PostEditor.tsx`, V5, 1-Pager 003(A1)

## 1. 범위

| 경로 | 권한 | 이번 단계 |
|---|---|---|
| `GET /boards` | 공개 | 구현. 닫힌 게시판도 `enabled=false`로 내려준다(프론트가 걸러서 보여줌). |
| `GET /posts?board&sort&page&size` | 공개 | 구현. `sort` ∈ latest · popular |
| `GET /posts/:id` | 공개 | 구현. 로그인 사용자 기준으로 `likedByMe` · `isRecipeFavorite` · `canEdit` · `canRegister`를 계산한다. |
| `POST /posts` · `PATCH` · `DELETE /posts/:id` | JWT · 작성자 | 구현 |
| `PUT /posts/:id/catalog` | 작성자 | 구현(아래 §2-A) |
| `GET /me/posts` | JWT | 구현 |
| 댓글 · 좋아요 · 레시피 즐겨찾기 | | 2단계 |
| 신고 · 업로드 | | 3단계 |

## 2. 결정

### A. 도감 등록을 1단계에 넣는다

프론트는 작성자이고 레시피가 있는데 `canRegister=false`이면 "재료와 조주법을 완성하면 도감에 등록할 수 있어요"라고 안내한다. 등록 기능 없이 false만 내려주면 이 안내가 틀린 말이 된다. 그래서 등록과 그에 따른 도감 쪽 변경을 함께 넣는다.
- **등록:** `cocktails`에 `source=community`, `slug=recipe-<글ID>` 행을 만든다. 이름 · 분류 · 도수는 레시피에서 복사하고, `abv_estimated=false`다(작성자가 입력한 값).
- **동기화:** 글의 레시피를 수정하면 이 요약 행도 같은 트랜잭션에서 갱신한다.
- **공개 여부:** 글이 삭제되거나 숨겨지면 목록과 상세에서 함께 사라진다. 상태 칼럼을 따로 두지 않고 글을 조인해서 판단한다.
- **도감 상세(유저 레시피):** 재료와 조주법은 `post_recipes`에서 읽고 `recipePostId`를 채운다. 재료 계량은 `"45 ml"`처럼 분량과 단위를 합쳐 만든다.

### B. 엔티티 매핑

| 대상 | 매핑 | 이유 |
|---|---|---|
| `Post` → `PostRecipe` | 연관 없이 `PostRecipeRepository.findById(postId)`로 따로 읽는다. | 반대쪽 `@OneToOne`은 지연 로딩이 되지 않아, 목록에서 글마다 레시피 쿼리가 하나씩 더 나간다(N+1). |
| `PostRecipe` → 재료 | `@ElementCollection` + `@OrderColumn(sort_order)` | `(post_id, sort_order)` 기본키와 그대로 맞는다. 수정할 때는 지우고 다시 넣는다(재료는 최대 30개). |
| 작성자 · 게시판 | `@ManyToOne(LAZY)`. 목록은 `@EntityGraph`로 한 번에 읽는다. | |

### C. 규칙

- **입력:** 계약 PostInput을 따른다. 레시피 게시판은 `recipe`가 필수이고, 질문 게시판은 `recipe`가 null이어야 한다.
- **길이 · 개수:** 제목 ≤ 120, 본문 ≤ 8000, 레시피 이름 ≤ 80, 도수 0~100, 재료 1~30개(분량 > 0, 단위 ≤ 12), 조주법 1~30단계(합쳐서 ≤ 4000자).
- **존재하지 않는 값:** 분류 · 재료 slug가 없으면 400 `UNKNOWN_CATEGORY` · `UNKNOWN_INGREDIENT`다.
- **게시판:** 닫힌 게시판에는 글을 쓸 수 없다(403 `BOARD_CLOSED`). 수정할 때 게시판은 바꿀 수 없다(400 `BOARD_IMMUTABLE`, 프론트도 선택을 막아 둠).
- **이미지:** `imageMediaId`는 본인이 올린 미디어여야 한다(아니면 400 `MEDIA_INVALID`). 업로드 기능은 3단계라서, 지금은 이미지를 붙이면 프론트의 업로드 요청이 실패한다. 응답의 `imageUrl`은 미디어 저장소가 정해질 때까지 null이다.
- **권한:** 수정 · 삭제 · 등록은 작성자만 할 수 있다(403 `FORBIDDEN`). 삭제되거나 숨겨진 글은 모든 경로에서 404 `POST_NOT_FOUND`다.
- **삭제:** `deleted_at`만 기록한다(소프트 삭제). 연결된 유저 도감도 조인 조건에 따라 함께 숨겨진다.
- **중복 등록:** 이미 등록한 글을 다시 등록하면 409 `CATALOG_ALREADY_REGISTERED`다. DB 유일 제약이 최종 판단이다.
- **요약문(excerpt):** 본문의 공백을 한 칸으로 합친 뒤 앞 140자를 쓴다.
- **응답:** `POST /posts`는 201 + `{ id }`, `PATCH`는 200 + `{ id }`, `DELETE` · 등록은 204다.

## 3. 가정

- 도감의 유저 레시피 탭에서 재료 이름으로 검색하는 기능(`q`)은 아직 공식 칵테일의 재료 테이블만 본다. 유저 레시피의 재료까지 검색하는 것은 후속 작업이다.
- 인기순은 `like_count DESC, created_at DESC`다. 좋아요는 2단계에서 생기므로 그 전에는 사실상 최신순과 같다.

## 4. 검증

- MockMvc:
  - 비로그인 쓰기 401
  - 입력 검증(필드 오류), 게시판별 레시피 필수 · 금지
  - 작성자가 아닌 사용자의 수정 · 삭제 403
  - 숨김 · 삭제 글 404
  - 응답 모양(PostSummary · PostDetail), canEdit · canRegister 계산
- 단위: 요약문 생성, 조주법 합친 길이 제한
- DB 통합(실제 SQL):
  - 작성 → 목록 · 상세 → 수정(레시피 재료 교체)
  - 도감 등록 → 도감 목록(community) · 상세 → 삭제 후 도감에서 사라짐
