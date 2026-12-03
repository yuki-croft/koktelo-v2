# 1-Pager 003 — 나머지 DB 스키마 (커뮤니티 · 즐겨찾기 · 고객 지원 · 알림 · 관리자)

- 작성일: 2026-12-04
- 상태: 진행(사용자 요청 "DB를 완성하는 작업을 시작하자", 2026-12-04)
- 근거: `docs/erd/erd.png`(2026-12-03 초안), `frontend/API-CONTRACT.md`, 프론트 입력 제한(`maxLength` 등)
- 범위: 테이블 · 제약 · 인덱스 · RLS(Flyway V5~V8). JPA 엔티티와 API는 기능별로 따로 구현한다. `ddl-auto=validate`는 매핑된 엔티티만 검사하므로, 테이블을 먼저 만들어도 서버 시작에 영향이 없다.

## 1. 마이그레이션 구성

| 버전 | 내용 | 테이블 |
|---|---|---|
| V5 | 커뮤니티 · 유저 레시피 | `boards`(2개 시드), `media`, `posts`, `post_recipes`, `post_recipe_ingredients`, `comments`, `post_likes`, `reports`, `cocktails` 변경 |
| V6 | 즐겨찾기 | `favorite_cocktails`, `favorite_recipes` |
| V7 | 고객 지원 · 알림 | `support_tickets`, `ticket_comments`, `opinion_groups`, `ticket_opinion_links`, `notifications` |
| V8 | 관리자 조치 내역 | `moderation_actions` |

모든 테이블에 RLS를 켜고 `anon` · `authenticated` 권한을 회수한다(V1~V4와 같은 규칙). 이미 적용된 V1~V4는 고치지 않는다.

## 2. 선택지와 결정

### A. 유저 레시피를 도감에 올리는 방식 (계약: "원본 게시글과 도감 상세가 같은 레시피 데이터를 사용")

| | A1. `cocktails`에는 요약만 두고 레시피 본문은 `post_recipes`에 한 번만 저장 | A2. 등록할 때 `cocktails` · `cocktail_ingredients`에 복사 | A3. 도감 목록을 `cocktails` + `post_recipes` UNION으로 구성 |
|---|---|---|---|
| 데이터 일치 | 재료와 조주법은 한 곳에만 있다. 요약(이름 · 분류 · 도수 · 이미지)은 글을 수정할 때 같이 갱신한다. | 글을 수정할 때마다 복사본 전체를 다시 맞춰야 한다. | 항상 일치한다. |
| 검색 · 필터 · 페이지 | 기존 `cocktails` 조회(Specification)를 그대로 쓴다. | 그대로 쓴다. | 조회를 새로 만들어야 하고 정렬 · 페이지 처리가 복잡해진다. |
| 변경량 | `cocktails`에 `recipe_post_id` 추가, `instructions_ko`를 공식 칵테일에만 필수로 바꿈 | 없음 | 큼 |

**선택: A1.** 계약 문장에 가장 가깝고, 이미 만든 도감 조회를 재사용할 수 있다.
- 공개 여부는 따로 저장하지 않는다. 연결된 글의 `hidden` · `deleted_at`을 조인해서 판단한다(계약 visibility_rules).
- 유저 레시피의 재료 검색(`q`)은 `post_recipe_ingredients`까지 확장해야 한다. 기능을 구현할 때 처리한다.

### B. 즐겨찾기

**선택: 테이블 2개.** 공식 칵테일(`favorite_cocktails`)과 유저 레시피(`favorite_recipes`, 원본 글 ID)를 나눈다. 계약 경로가 `/me/favorites/:slug`와 `/me/favorites/recipes/:id`로 나뉘어 있고, 유저 레시피 즐겨찾기는 도감 공개 여부와 독립적이다. 하나로 합치면 대상 칼럼 두 개 중 하나만 채우는 CHECK가 필요하고 FK도 흐려진다.

### C. 삭제 방식

| 대상 | 방식 | 이유 |
|---|---|---|
| 게시글 · 댓글 | `deleted_at` 기록(소프트 삭제) | 신고 처리와 연결 도감 상태 동기화 때 원본이 필요하다. |
| 즐겨찾기 · 좋아요 · 알림 | 행 삭제. 사용자가 삭제되면 같이 삭제(CASCADE) | 사용자 개인 상태라서 |
| 게시글 · 댓글 · 문의 · 조치 내역의 작성자 FK | 사용자 삭제를 막음(RESTRICT) | 계정 삭제 기능이 아직 없다. 실수로 콘텐츠가 사라지는 것을 막는다. |

### D. 개수(좋아요 · 댓글)

`posts.like_count` · `comment_count`를 목록용 캐시로 둔다. 실제 기준은 `post_likes`와 `comments`이고, 같은 트랜잭션에서 함께 갱신한다. 인기순 정렬(`sort=popular`)을 위해 인덱스를 건다.

## 3. 제약 (계약 · 화면 기준)

| 항목 | 제약 |
|---|---|
| 게시판 | `key` ∈ recipes · questions(시드 2개), 이름 ≤ 40, 설명 ≤ 160 |
| 게시글 | 제목 ≤ 120, 본문 ≤ 8000 |
| 레시피 | 이름 ≤ 80, 도수 0~100 또는 null, 조주법 ≤ 4000(줄바꿈으로 단계 구분, 기존 `instructions_ko`와 같은 방식) |
| 레시피 재료 | 분량 > 0, 단위 ≤ 12, 재료는 `ingredients` FK |
| 댓글 | ≤ 1000 |
| 신고 | 사유 ≤ 500, 상태 ∈ open · dismissed · actioned, 같은 사용자가 같은 글을 두 번 신고할 수 없음 |
| 업로드 | JPEG · PNG · WebP, ≤ 5MB, 저장소 키는 유일 |
| 문의 | 제목 ≤ 120, 본문 ≤ 5000, 상태 ∈ open · in_progress · resolved, AI 상태 ∈ pending · complete · failed(서로 독립) |
| 문의 댓글 | 출처 ∈ ai · staff. staff 댓글은 `staff_id`가 필수이고 ai 댓글은 비워 둔다. 문의 하나에 AI 댓글은 1건만(부분 유일 인덱스) |
| 의견 그룹 | 문의와 그룹은 다대다이고, 같은 쌍은 한 번만 들어간다(PK) |
| 알림 | 종류 ∈ comment · ticket_reply, 제목 ≤ 120, 설명 ≤ 300, `target_path`는 `/`로 시작(프론트 내부 경로) |
| 조치 내역 | 조치 ∈ suspend · ban · restore · grant_admin · revoke_admin, 사유 ≤ 240. suspend는 `suspended_until`이 필수 |

## 4. 가정 · 남은 결정

- **미디어 파일 저장소:** 미정이다(Supabase Storage 예정). DB에는 키와 형식만 저장한다. 글에 연결되지 않은 업로드를 정리하는 기준(PENDING_4)은 업로드 기능을 구현할 때 정한다.
- **신고 재접수:** 같은 사용자의 같은 글 재신고는 막는다. 기각된 뒤에 다시 신고를 허용할지는 운영 정책으로 남긴다.
- **AI 재시도:** 정책(PENDING_4)에 대비해 `ai_attempts` · `ai_updated_at` 칼럼만 미리 둔다.
- **세션 테이블:** 필요 없다. ADR-002로 JWT를 쓰기 때문이다(ERD의 회색 상자 제거).

## 5. 검증

- 로컬 PostgreSQL 16에 V1 · V3~V8을 적용한다(V2 시드 대신 소량 데이터).
- CHECK · UNIQUE · FK 위반이 실제로 거부되는지 확인한다: 길이 초과, 잘못된 상태 값, 중복 신고, 문의당 AI 댓글 2건, staff 댓글의 staff_id 누락, 공식 칵테일의 조주법 누락, 유저 레시피의 글 연결 누락.
- CASCADE · RESTRICT 동작과 모든 테이블의 RLS 활성 여부를 확인한다.
