# 1-Pager 032: 도감 정합성 · 운영 신호 · 문서

- 작성일: 2026-12-07
- 상태: 완료
- 근거: 재점검 25 · 26 · 30 · 32 · 36 · 37 · 31(선택), 기획 리뷰 9. [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/032-catalog-signals-docs` · 마이그레이션 없음 · 선행 026

## 1. 문제

| 번호 | 현상 | 원인 |
|---|---|---|
| 25 | 유저 레시피를 재료 이름으로 검색하면 나오지 않음 | `CocktailSpecifications.nameOrIngredientContains`가 공식 도감 재료(`CocktailIngredient`)만 본다 |
| 26 | 도수를 직접 고치면 "알코올 여부"가 어긋남 | `Cocktail.syncSummary`가 `alcoholic`을 다시 계산하지 않는다 |
| 30 | DB가 죽어도 `/health`가 200 | 본문의 `db`만 `down` |
| 32 | 요청 한도에 걸려도 몇 초 기다릴지 안 보임 | 클라이언트가 `Retry-After`를 버리고, 본문에도 값이 없다 |
| 36 | README·DB 초기화 안내가 현재와 다름 | 수동 도감 등록 설명, `page_disign/` 오타(실제 `page_design/`), V17·17개 기준 |
| 37 | 계약 문서 안에서 게시판 신설 가능 여부가 서로 다름 | `current_admin_scope` 문장 |

## 2. 설계

### 2-1. 25 — 유저 레시피 재료로도 검색

`catalog/repository/CocktailSpecifications.java`:

```java
public static Specification<Cocktail> nameOrIngredientContains(String keyword) {
    String pattern = LikePattern.contains(keyword);
    return (root, query, cb) -> cb.or(
            like(cb, root.get("nameKo"), pattern),
            like(cb, root.get("nameEn"), pattern),
            cb.exists(ingredientNameMatches(root, query, cb, pattern)),
            cb.exists(recipeIngredientNameMatches(root, query, cb, pattern)));   // 추가
}

/** 유저 레시피(원본 글의 post_recipe_ingredients)의 재료 이름 */
private static Subquery<Long> recipeIngredientNameMatches(
        Root<Cocktail> cocktail, CriteriaQuery<?> query, CriteriaBuilder cb, String pattern) {
    Subquery<Long> subquery = query.subquery(Long.class);
    Root<PostRecipe> recipe = subquery.from(PostRecipe.class);
    Join<PostRecipe, RecipeLine> line = recipe.join("lines");
    Join<RecipeLine, Ingredient> ingredient = line.join("ingredient");
    return subquery.select(recipe.<Long>get("postId")).where(
            cb.equal(recipe.get("postId"), cocktail.get("recipePostId")),
            cb.or(like(cb, ingredient.get("nameKo"), pattern), like(cb, ingredient.get("nameEn"), pattern)));
}
```

공식 칵테일은 `recipePostId`가 null이라 이 조건에 걸리지 않는다. 공개 여부는 기존 `communityPostVisible`이 따로 거른다.

### 2-2. 26 — 알코올 여부 규칙 하나로

규칙: **도수가 없으면 `true`(아직 모름), 있으면 0보다 큰지.**

`catalog/domain/Cocktail.java`:

```java
/** 알코올 여부 규칙(1-Pager 032). AbvStore.complete의 SQL `is_alcoholic = (:abv > 0)`도 같은 규칙이다(그 경로는 도수가 항상 있음). */
public static boolean alcoholicFor(BigDecimal abv) {
    return abv == null || abv.signum() > 0;
}
```

- `community(...)`의 `cocktail.alcoholic = abv == null || abv.signum() > 0;` → `alcoholicFor(abv)`.
- `syncSummary(...)` 끝에 `this.alcoholic = alcoholicFor(abv);`.
- `community/abv/AbvStore.java`의 `is_alcoholic = (:abv > 0)` 위에 "규칙은 `Cocktail.alcoholicFor`와 같다" 주석만 단다. SQL은 바꾸지 않는다.

### 2-3. 30 — DB 장애 시 503

`common/web/HealthController.java`:

```java
@GetMapping("/api/v1/health")
public ResponseEntity<HealthResponse> health() {
    String db = databaseStatus();
    HttpStatus status = DB_UP.equals(db) ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
    return ResponseEntity.status(status).body(new HealthResponse("ok", db));
}
```

본문 형식은 그대로다. DB가 내려가면 `{ "status": "ok", "db": "down" }` + 503.

### 2-4. 32 — 기다릴 시간을 본문과 화면에

**백엔드** `common/ratelimit/RateLimitFilter.java`:

```java
ProblemDetail problem = ProblemDetails.of(code);
problem.setProperty("retryAfterSeconds", retryAfter.get());
objectMapper.writeValue(response.getOutputStream(), problem);
```

헤더 `Retry-After`도 그대로 둔다. 본문에 넣으면 교차 출처 개발 모드에서도 CORS 노출 설정 없이 읽을 수 있다.

**프런트엔드**

- 새 파일 `shared/api/retryAfter.ts`(+ `retryAfter.test.ts`). `client.ts`를 import하지 않는다(`client.ts`는 `import.meta.env`를 써서 `node --test`에서 불러올 수 없다).

```ts
/** Retry-After 헤더(초)를 숫자로. 없거나 숫자가 아니면 undefined. */
export function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined
  const seconds = Number(header)
  return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds) : undefined
}

export function rateLimitText(seconds?: number): string {
  return seconds ? `요청이 많아요. ${seconds}초 뒤 다시 시도해 주세요.` : '요청이 많아 잠시 쉬고 있어요. 조금 뒤 다시 시도해 주세요.'
}
```

- `types.ts`의 `ProblemDetail`에 `retryAfterSeconds?: number`.
- `client.ts`의 `fetchJson`, `openStream` 오류 분기: 본문에 `retryAfterSeconds`가 없으면 `parseRetryAfter(response.headers.get('Retry-After'))`로 채운다.
- `shared/text.ts`의 `errorText`: **`code` 검사보다 먼저** `if (error.status === 429) return rateLimitText(error.problem.retryAfterSeconds)`. 기존 429 줄은 지운다.

### 2-5. 36 · 37 — 문서

| 파일 | 고칠 내용 |
|---|---|
| `README.md` 22행 | 레시피 게시판 글은 저장하면 **자동으로** 유저 도감에 들어간다(1-Pager 024, V18). 수동 `PUT /posts/:id/catalog` 설명을 지운다. 실제 동작을 `CommunityCatalogService`에서 확인하고 그대로 적는다 |
| `README.md` 8 · 30행 | `page_disign/` → `page_design/` |
| `backend/db-tools/README.md` 14행 | "V1~V17", "17 migrations" → 합친 시점의 마지막 번호(031까지 합쳤으면 V1~V22, "22 migrations"). 번호를 바꾸는 대신 "`db/migration`의 마지막 버전까지"라고 쓰고 예시로 현재 숫자를 괄호에 둔다 |
| `frontend/API-CONTRACT.md` 378행 | "게시판 신설·삭제는 현재 프론트 호출에 없다" → "게시판 신설은 관리 화면(`AdminBoards`)이 `POST /admin/boards`로 호출한다. 게시판 삭제와 관리자용 숨김 글 본문 상세는 없다." (삭제 API가 실제로 없는지 컨트롤러에서 확인) |

### 2-6. 31 (선택)

상세 화면 진입 모션은 시연 품질 항목이다. 이 PR에서는 하지 않고, 시간이 남으면 별도 PR로 한다.

## 3. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `catalog/repository/CocktailSpecifications.java` | 유저 레시피 재료 서브쿼리 |
| `catalog/domain/Cocktail.java` | `alcoholicFor`, `syncSummary` |
| `community/abv/AbvStore.java` | 주석만 |
| `common/web/HealthController.java` | 503 |
| `common/ratelimit/RateLimitFilter.java` | `retryAfterSeconds` |
| `frontend/src/shared/api/retryAfter.ts` (+ test), `client.ts`, `types.ts`, `shared/text.ts` | 2-4 |
| `README.md`, `backend/db-tools/README.md`, `frontend/API-CONTRACT.md` | 2-5, 429 본문의 `retryAfterSeconds`, health 503 |

## 4. 하지 말 것

- `AbvStore`의 SQL을 엔티티 경로로 바꾸지 않는다(두 경로 유지, 규칙만 같게).
- 검색에 새 인덱스나 전문 검색을 도입하지 않는다.

## 5. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 이름에 재료명이 없는 공식 레시피와 유저 레시피가 재료 이름으로 검색됨 | DB 통합 | `CatalogDatabaseIT.searchFindsByIngredientName`: 이름이 재료와 무관한 유저 레시피 글을 만들고 그 재료의 한글 이름으로 도감 검색 → 포함. 공식 칵테일 하나도 같은 방식으로 확인 |
| 수동 경로: 도수 0 → 12 → 0에서 알코올 여부 false → true → false | DB 통합 | `CommunityDatabaseIT.alcoholicFollowsManualAbv`(글 작성·수정으로) |
| AI 경로: 도수 없음(true) → AI 완료 0(false), 다시 도수 비움(true) → AI 완료 12(true) | DB 통합 | `CommunityDatabaseIT.alcoholicFollowsAiAbv`(`AbvStore.complete` 직접 호출) |
| `alcoholicFor` 규칙 | 단위 | `CocktailTest`: null → true, 0 → false, 0.1 → true |
| DB 장애 시 health 503, 정상 200 | 웹 | `HealthControllerTest`(`JdbcTemplate` 목이 `DataAccessException`) |
| 429 본문에 `retryAfterSeconds` | 웹 | `RateLimitFilterTest` |
| 헤더 해석과 문구 | node 단위 | `retryAfter.test.ts`: `'30'` → 30, `null` → undefined, `'abc'` → undefined, `'1.2'` → 2, 문구 두 가지 |

## 6. 검증 결과

- 2026-12-08 · [구현 커밋 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/48021908364)에서 `backend`·`frontend` 통과. [DB 통합 테스트 게이트](https://github.com/yuki-croft/koktelo-v2/actions/runs/48021908364/job/147324809816#step:7:1) 통과, 10개 클래스에서 테스트 39개 실행, 건너뜀 0.
- PostgreSQL에서 공식·유저 레시피의 재료명 검색과 수동·AI 경로의 도수에 따른 알코올 분류를 확인했다.
- 웹 테스트에서 DB 장애의 503, 정상의 200, 429 응답 본문의 대기 시간을 확인했다. 프런트엔드 단위 테스트에서 대기 시간 헤더 해석과 안내 문구를 확인했다.
- 수동 점검 항목 없음. [PR 최신 검사](https://github.com/yuki-croft/koktelo-v2/pull/9/checks)
