# 데이터베이스 설계

> 소유: Claude · PostgreSQL 17 + Flyway + Spring Data JPA
> 스키마 변경은 **Claude 승인 필수** (GPT는 티켓 스레드에 제안). 실제 정의는 `backend/src/main/resources/db/migration/V*__*.sql`이 기준이며, 이 문서는 설계 의도를 설명한다.

## 1주 MVP 범위 (V1 마이그레이션)

| 포함 | 후순위 (해당 기능 착수 시 새 마이그레이션) |
|---|---|
| users, expert_profiles, expert_applications | sessions(현재 서버 메모리 세션), notifications, reports |
| categories, glasses, ingredients, ingredient_aliases, cocktails, cocktail_ingredients, tags, cocktail_tags | post_bookmarks, comment_likes, post_media(다중 이미지) |
| meals, food_pairings, cocktail_reviews, cocktail_notes | translation_suggestions, ai_jobs(현재 메모리) |
| boards, posts, post_cocktails, comments, post_likes | `cocktails.variant_of_id` 활용 화면, `view_count` 집계 |
| favorites, user_bar_ingredients, media, ai_cache, etl_runs | |

MVP 단순화: 커뮤니티 레시피 승격은 **전문가 1명 검증 → `expert_verified`** (좋아요 임계값 단계 생략), 댓글은 대댓글 없이 1단계, 게시글 이미지는 1장(`posts.image_media_id`).

## 공통 규칙

- PK: `id uuid` (Hibernate `GenerationType.UUID`). 외부 데이터는 별도 `external_id`(유니크)로 연결.
- 모든 테이블: `created_at`, `updated_at`. 사용자 작성물은 `deleted_at`(소프트 삭제).
- URL에 쓰는 엔티티는 `slug`(유니크, 영문 소문자-하이픈).
- 한국어/영문 병기 컬럼은 `*_en`, `*_ko`. 기계 생성 값은 `*_status`(`machine` | `reviewed`).
- **역할 스냅샷**: 리뷰 · 댓글 · 노트에는 작성 당시 역할(`author_role`)을 저장한다. 나중에 역할이 바뀌어도 "전문가 답변/평점" 기록이 유지된다.
- 집계 캐시 컬럼(평점 평균, 좋아요 수 등)은 원본 변경과 **같은 트랜잭션**에서 갱신한다.
- 검색: `pg_trgm` GIN 인덱스 (`name_ko`, `name_en`, 게시글 `title`).

## ERD (요약)

```mermaid
erDiagram
  users ||--o| expert_profiles : has
  users ||--o{ expert_applications : submits
  users ||--o{ favorites : marks
  users ||--o{ user_bar_ingredients : owns
  users ||--o{ posts : writes
  users ||--o{ comments : writes
  users ||--o{ cocktail_reviews : rates

  cocktails }o--|| categories : in
  cocktails }o--|| glasses : served_in
  cocktails ||--o{ cocktail_ingredients : uses
  ingredients ||--o{ cocktail_ingredients : used_by
  ingredients ||--o{ ingredient_aliases : aka
  ingredients }o--o| ingredients : parent
  cocktails ||--o{ cocktail_tags : tagged
  tags ||--o{ cocktail_tags : tags
  cocktails }o--o| cocktails : variant_of
  cocktails ||--o{ cocktail_reviews : reviewed
  cocktails ||--o{ cocktail_notes : expert_notes
  cocktails ||--o{ food_pairings : pairs
  meals ||--o{ food_pairings : suggested

  boards ||--o{ posts : contains
  posts ||--o{ comments : has
  posts }o--o{ cocktails : mentions
  posts |o--o| cocktails : recipe_of
```

## 1. 사용자 · 인증

**users**
| 컬럼 | 타입 | 비고 |
|---|---|---|
| id | uuid PK | |
| email | text unique | 소문자 정규화 |
| password_hash | text | BCrypt (`{bcrypt}` 접두사) |
| handle | text unique | `@handle`, 프로필 URL |
| display_name | text | |
| avatar_media_id | uuid FK→media null | |
| bio | text null | |
| role | enum `member` `expert` `moderator` `admin` | 기본 `member` |
| theme_pref | enum `system` `light` `dark` | 기본 `system` |
| quality_pref | enum `auto` `liquid` `standard` `lite` | 기본 `auto` |
| deleted_at | timestamptz null | 탈퇴 |

**sessions** (후순위) — MVP는 Spring Security 서버 메모리 세션을 쓴다. 재시작 후에도 로그인을 유지해야 하면 `spring-session-jdbc` 표준 테이블을 추가한다.

**expert_profiles** (전문가 승인 시 생성)
| 컬럼 | 비고 |
|---|---|
| user_id PK FK | |
| title | 예: "바텐더 (8년차)" |
| specialties | text[] — 예: `classic`, `tiki`, `whisky` |
| career_years | int |
| verified_at, verified_by | 승인 관리자 |

**expert_applications**
| 컬럼 | 비고 |
|---|---|
| id, user_id | |
| status | `pending` `approved` `rejected` `withdrawn` |
| claim | jsonb — 경력 · 자격(예: 조주기능사) · 소속 |
| evidence_media_ids | uuid[] — 증빙(관리자만 열람, 처리 후 90일 뒤 삭제) |
| reviewer_id, review_note, reviewed_at | |

## 2. 카탈로그 (도감)

**categories**, **glasses** — `id`, `slug`, `name_en`, `name_ko`, `external_name`(원본 문자열).

**ingredients**
| 컬럼 | 비고 |
|---|---|
| id, slug, external_name | |
| name_en, name_ko, name_ko_status | |
| kind | enum `spirit` `liqueur` `wine` `beer` `mixer` `juice` `syrup` `bitters` `dairy` `garnish` `other` |
| parent_id | 상위 재료 (Light rum → Rum). 대체 가능 판단에 사용 |
| abv | numeric null |
| description_en, description_ko, description_ko_status | |
| image_url | |

**ingredient_aliases** — `alias_normalized`(unique) → `ingredient_id`. ETL과 사용자 레시피 입력에서 재료 매칭에 사용.

**cocktails**
| 컬럼 | 비고 |
|---|---|
| id, slug | |
| source | enum `official`(TheCocktailDB) `community` `expert` |
| status | enum `draft` `published` `hidden` |
| verification | enum `none` `community` `expert_verified` — 커뮤니티 레시피 승격 단계 |
| external_id | TheCocktailDB `idDrink` (official만) |
| author_id | community/expert 레시피 작성자 |
| variant_of_id | 원본 칵테일 (변형 레시피) |
| name_en, name_ko, name_ko_status | |
| category_id, glass_id | |
| alcoholic | enum `alcoholic` `non_alcoholic` `optional` |
| instructions_en, instructions_ko, instructions_ko_status | |
| image_url / image_media_id | official은 URL, 커뮤니티는 업로드 |
| abv_estimate | numeric null |
| flavor | jsonb `{sweet, sour, bitter, strength, fizz, creamy, fruity, herbal}` 각 0~5 |
| flavor_status | `machine` `reviewed` |
| embedding | real[] (1024) |
| 집계 캐시 | `rating_general_avg`, `rating_general_count`, `rating_expert_avg`, `rating_expert_count`, `favorite_count`, `view_count`, `popularity_score` |

**cocktail_ingredients**
| 컬럼 | 비고 |
|---|---|
| cocktail_id, position | PK (cocktail_id, position) |
| ingredient_id | |
| amount | numeric null — 파싱된 수량 |
| unit | enum `ml` `oz` `cl` `tsp` `tbsp` `dash` `part` `piece` `slice` `cup` `splash` `to_taste` `other` |
| amount_ml | numeric null — ml 환산 (가능할 때) |
| measure_raw | text — 원문 (`1 1/2 oz`) |
| is_optional | bool (garnish 등) |
| note | text null |

**tags** — `id`, `slug`, `name_ko`, `kind`(`flavor` `mood` `occasion` `season` `base`). AI 출력은 이 어휘로 제한한다.
**cocktail_tags** — (`cocktail_id`, `tag_id`), `source`(`ai` `expert` `editor`).

**meals** — TheMealDB 정제본: `external_id`, `name_en`, `name_ko`, `category`, `area`, `instructions_en`, `instructions_ko`, `image_url`, `youtube_url`. **meal_ingredients**는 cocktail_ingredients와 같은 구조(단순화).

## 3. 도감 × 커뮤니티 통합

**cocktail_reviews** (평점 + 테이스팅 노트)
| 컬럼 | 비고 |
|---|---|
| id, cocktail_id, user_id | unique(cocktail_id, user_id) — 1인 1리뷰 |
| author_role | 작성 당시 역할 → 전문가/일반 평점 분리 집계 |
| rating | smallint 1~10 (별 0.5 단위 표시) |
| body | text null |
| flavor_feedback | jsonb null — 맛 프로필 체감값 (전문가 입력은 `flavor` 보정에 사용) |
| helpful_count | |

**cocktail_notes** (전문가 노트 — 도감 상세에 노출)
| 컬럼 | 비고 |
|---|---|
| id, cocktail_id, author_id, author_role | 작성은 expert 이상 |
| kind | enum `tip` `variation` `history` `technique` `substitution` |
| body | 마크다운 |
| upvote_count | |

**food_pairings**
| 컬럼 | 비고 |
|---|---|
| id, cocktail_id | |
| meal_id | null 가능 (MealDB에 없는 음식) |
| food_name_ko, food_name_en, reason_ko | |
| source | enum `ai` `expert` `community` |
| author_id, author_role | ai면 null |
| ai_model, prompt_version | source=ai일 때 |
| vote_count | |

## 4. 커뮤니티

**boards**
| slug | 이름 | kind | 작성 권한 |
|---|---|---|---|
| `free` | 자유 | general | member+ |
| `qna` | 질문 · 답변 | qna | member+ (전문가 답변 강조) |
| `recipes` | 레시피 공유 | recipe | member+ (구조화 레시피 필수) |
| `reviews` | 시음 후기 | review | member+ |
| `columns` | 전문가 칼럼 | column | **expert+** |
| `notice` | 공지 | notice | admin |

컬럼: `id`, `slug`, `name`, `kind`, `write_policy`(`member` `expert` `admin`), `sort_order`.

**posts**
| 컬럼 | 비고 |
|---|---|
| id, board_id, author_id, author_role | |
| title, body(마크다운) | |
| recipe_cocktail_id | recipes 게시판: 연결된 `cocktails`(source=community) |
| status | `published` `hidden`(신고 처리) |
| is_pinned | |
| accepted_comment_id | qna 채택 답변 |
| 집계 캐시 | `like_count`, `comment_count`, `view_count`, `bookmark_count` |
| deleted_at | |

**post_cocktails** — (`post_id`, `cocktail_id`) 글에서 언급한 칵테일 → 도감 상세 "관련 글".
**post_media** — (`post_id`, `media_id`, `position`).
**comments** — `id`, `post_id`, `parent_id`(1단계 대댓글만), `author_id`, `author_role`, `body`, `like_count`, `deleted_at`.
**post_likes**, **comment_likes**, **post_bookmarks** — (`user_id`, 대상 id) PK.

## 5. 개인화

**favorites** — (`user_id`, `cocktail_id`) PK, `created_at`.
**user_bar_ingredients** — (`user_id`, `ingredient_id`) PK. v1의 "내 재료"를 서버로 이전.

## 6. 운영

**reports** — `id`, `reporter_id`, `target_type`(`post` `comment` `review` `note` `user`), `target_id`, `reason`(enum + 상세), `status`(`open` `actioned` `dismissed`), `handled_by`, `handled_at`.
**translation_suggestions** — `id`, `target_type`(`cocktail` `ingredient` `meal`), `target_id`, `field`(`name_ko` `instructions_ko` `description_ko`), `suggested_text`, `author_id`, `author_role`, `status`(`pending` `applied` `rejected`), `handled_by`. 전문가 제안은 즉시 반영 + 기록, 일반 제안은 운영자 승인 후 반영(반영 시 `*_status = reviewed`).
**notifications** — `id`, `user_id`, `type`(`comment` `reply` `accepted` `expert_approved` `report_result` `recipe_verified`), `payload` jsonb, `read_at`.
**media** — `id`, `owner_id`, `storage_key`, `mime`, `bytes`, `width`, `height`, `purpose`(`avatar` `post` `recipe` `evidence` `ai_input`).
**ai_cache** — `id`, `task`, `model`, `prompt_version`, `input_hash`, `output` jsonb, `created_at`. unique(`task`, `model`, `prompt_version`, `input_hash`).
**ai_jobs** — `id`, `user_id`, `task`, `status`(`queued` `running` `done` `failed`), `progress`, `result` jsonb, `error`, timestamps.
**etl_runs** — `id`, `stage`, `started_at`, `finished_at`, `stats` jsonb.

## 7. 핵심 쿼리 설계 메모

- **내 바로 만들 수 있는 칵테일**: 칵테일별 `필수 재료 수` 대비 `보유(또는 상위 재료 보유) 수` → 100% / 1개 부족 / 2개 부족 그룹.
- **도감 정렬**: `popular`(popularity_score), `rating_expert`, `rating_general`, `name`, `newest`.
- **popularity_score**: `favorite_count*3 + review_count*2 + view_count*0.05` (주 1회 재계산, 가중치는 조정 가능).
- **커뮤니티 레시피 승격**: `verification` 상태 전이 — 좋아요 10개 이상이면 `community`(도감 노출), 전문가 2명 검증이면 `expert_verified`. 임계값은 설정값.
