# 1-Pager 034: 바뀌지 않는 조회 데이터의 메모리 캐시

- 작성일: 2026-12-09
- 상태: 완료(CI 확인 대기)
- 근거: 사용자 요청(조회마다 DB를 읽지 말고 캐시 메모리 사용). 범위는 "바뀌지 않는 데이터만"으로 확정(2026-12-09)
- 브랜치: `feat/034-read-cache` · 마이그레이션 없음

## 1. 문제

모든 조회가 매번 Supabase(PostgreSQL)를 읽는다. 서버와 DB가 다른 곳에 있어 쿼리마다 왕복 시간이 든다. 그런데 일부 데이터는 배포 사이에 바뀌지 않는다.

| 데이터 | API | 실행 중 바꾸는 코드 |
|---|---|---|
| 칵테일·재료 카테고리 | `GET /meta/filters` | 없음(마이그레이션만) |
| 재료 330종 | `GET /ingredients`, `GET /ingredients/{slug}` | 없음(마이그레이션만) |
| 공식 칵테일 597종 | `GET /cocktails`(`source=official`, 기본값), `GET /cocktails/{slug}`(공식) | 없음. `AbvStore`·`CensorStore`·`DemoPhotoStore`·`CommunityCatalogService`는 유저 레시피 행(`recipe_post_id`)만 바꾼다 |
| 게시판 목록 | `GET /boards` | 운영자의 게시판 추가·수정(`BoardAdminService`) |

## 2. 결정

- **위 네 가지만 서버 메모리(Caffeine)에 캐시한다.**
- **캐시하지 않는 것과 이유**
  - 유저 레시피 도감(`source=community`)과 상세: 숨긴 글이 즉시 사라져야 한다(재점검 원인 C, 1-Pager 027·028).
  - 글·댓글·좋아요·알림·즐겨찾기·문의·관리자 화면: 자주 바뀌거나 사용자마다 다르다.
  - 요청마다 하는 사용자 조회(`UserJwtAuthenticationConverter`): 정지와 비밀번호 변경이 즉시 반영돼야 한다(결정 2).
- **즐겨찾기 표시는 캐시 밖에서 붙인다.** `CatalogController`가 서비스 결과에 `withFavorite`로 사용자별 값을 덧입히므로, 서비스 결과는 사용자와 무관하다. 캐시는 서비스 메서드에만 건다.
- **서버가 여러 대이거나 꺼질 때.** Vercel 컨테이너는 5분 동안 요청이 없으면 꺼지고, 다시 뜨면 캐시는 빈 상태로 시작한다. 인스턴스끼리 캐시를 나누지 않는다. 그래서 바뀌는 데이터(게시판)는 만료 시간을 짧게(5분) 두고, 바꾼 인스턴스에서는 커밋 뒤 바로 비운다.

## 3. 설계

### 3-1. `common/config/CacheConfig.java` (새 파일)

```java
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String CATALOG_FILTERS = "catalogFilters";
    public static final String INGREDIENT_SEARCH = "ingredientSearch";
    public static final String INGREDIENT_DETAIL = "ingredientDetail";
    public static final String OFFICIAL_COCKTAIL_SEARCH = "officialCocktailSearch";
    public static final String OFFICIAL_COCKTAIL_DETAIL = "officialCocktailDetail";
    public static final String BOARDS = "boards";

    private static final Duration STATIC_TTL = Duration.ofHours(1);
    private static final Duration BOARDS_TTL = Duration.ofMinutes(5);

    @Bean
    public CacheManager cacheManager() {
        SimpleCacheManager caches = new SimpleCacheManager();
        caches.setCaches(List.of(
                cache(CATALOG_FILTERS, 1, STATIC_TTL),
                cache(INGREDIENT_SEARCH, 500, STATIC_TTL),
                cache(INGREDIENT_DETAIL, 400, STATIC_TTL),
                cache(OFFICIAL_COCKTAIL_SEARCH, 500, STATIC_TTL),
                cache(OFFICIAL_COCKTAIL_DETAIL, 700, STATIC_TTL),
                cache(BOARDS, 1, BOARDS_TTL)));
        caches.initializeCaches();
        // 트랜잭션 안의 put·evict는 커밋 뒤에 적용한다. 게시판 수정이 롤백되면 캐시를 비우지 않는다.
        return new TransactionAwareCacheManagerProxy(caches);
    }

    private static CaffeineCache cache(String name, long maxEntries, Duration ttl) {
        return new CaffeineCache(name, Caffeine.newBuilder().maximumSize(maxEntries).expireAfterWrite(ttl).build());
    }
}
```

- 개수 상한은 검색어 조합이 많아져도 메모리가 늘지 않게 하는 값이다. 공식 칵테일은 597종, 재료는 330종이다.
- 별도 `@Configuration` 클래스에 두므로 `@WebMvcTest` 슬라이스에는 들어가지 않는다(슬라이스는 `@Configuration`을 스캔하지 않는다). 컨트롤러 테스트의 서비스 대역은 캐시되지 않는다.

### 3-2. 서비스에 붙일 어노테이션

| 메서드 | 어노테이션 |
|---|---|
| `CatalogMetaService.filters()` | `@Cacheable(CacheConfig.CATALOG_FILTERS)` |
| `IngredientQueryService.search(keyword, categorySlug, page, size)` | `@Cacheable(CacheConfig.INGREDIENT_SEARCH)` (네 인자가 키) |
| `IngredientQueryService.detail(slug)` | `@Cacheable(CacheConfig.INGREDIENT_DETAIL)` |
| `CocktailQueryService.search(condition, page, size)` | `@Cacheable(cacheNames = CacheConfig.OFFICIAL_COCKTAIL_SEARCH, condition = "#condition.source() == T(com.koktelo.catalog.domain.CocktailSource).OFFICIAL")` |
| `CocktailQueryService.detail(slug)` | `@Cacheable(cacheNames = CacheConfig.OFFICIAL_COCKTAIL_DETAIL, unless = "#result.source() != 'official'")` |
| `PostQueryService.boards()` | `@Cacheable(CacheConfig.BOARDS)` |
| `BoardAdminService.update(...)`, `create(...)` | `@CacheEvict(cacheNames = CacheConfig.BOARDS, allEntries = true)` |

- 공식 칵테일 상세: 캐시를 먼저 보고, 없으면 실행한 뒤 결과가 공식일 때만 저장한다. 유저 레시피 slug(`recipe-…`)는 저장되지 않으므로 매번 DB에서 공개 여부를 확인한다.
- 없는 slug는 예외로 끝나므로 저장되지 않는다.
- 캐시된 값은 레코드와 `toList()`로 만든 불변 목록이라 호출한 쪽이 바꿀 수 없다.
- `BoardAdminService.boards()`(운영자 목록)는 캐시하지 않는다.

### 3-3. 의존성 (`backend/build.gradle.kts`)

```kotlin
implementation("org.springframework.boot:spring-boot-starter-cache")
// 조회 캐시(1-Pager 034). 버전은 Boot BOM이 관리한다.
implementation("com.github.ben-manes.caffeine:caffeine")
```

## 4. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `backend/build.gradle.kts` | 의존성 두 줄 |
| `common/config/CacheConfig.java` | 새 파일(3-1) |
| `catalog/service/CatalogMetaService.java` · `IngredientQueryService.java` · `CocktailQueryService.java` | `@Cacheable`(3-2) |
| `community/service/PostQueryService.java` · `BoardAdminService.java` | `@Cacheable`·`@CacheEvict`(3-2) |
| `src/test/java/com/koktelo/common/config/CacheConfigTest.java` | 새 테스트(7절) |

## 5. API 변화

없다. 응답 모양과 상태 코드는 그대로다. 바뀌는 것은 같은 조회의 두 번째부터 DB를 읽지 않는다는 점뿐이다.

## 6. 하지 말 것

- 유저 레시피·글·댓글·알림·사용자 조회·관리자 조회에 캐시를 붙이지 않는다.
- 컨트롤러나 응답 헤더(`Cache-Control`)를 바꾸지 않는다. 사용자별 응답의 기본 헤더(저장 금지)는 그대로 둔다(`CatalogControllerTest`가 고정).
- Redis 같은 외부 캐시를 추가하지 않는다.

## 7. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 필터·재료 검색·공식 칵테일 검색·공식 상세는 같은 인자로 두 번 불러도 DB를 한 번만 읽음 | 단위(캐시 설정 + 저장소 대역) | `CacheConfigTest` |
| 재료 검색은 인자가 다르면 따로 읽음 | 단위 | `CacheConfigTest.ingredientSearchIsCachedPerArguments` |
| 유저 레시피 검색은 캐시하지 않음 | 단위 | `CacheConfigTest.communitySearchIsNotCached` |
| 유저 레시피 상세는 저장되지 않음 | 단위 | `CacheConfigTest.communityDetailIsNotStored` |
| 게시판 목록은 캐시하고, 운영자가 수정하면 비움 | 단위 | `CacheConfigTest.boardsAreCachedUntilAdminChange` |
| 글을 지우면 같은 조건의 유저 레시피 검색에서 바로 빠지고, 상세는 바로 404 | DB 통합(기존, 캐시가 켜진 전체 컨텍스트) | `CommunityDatabaseIT.recipePostLifecycleWithCatalog`: 같은 조건으로 삭제 전 `contains` → 삭제 뒤 `doesNotContain`, `cocktailService.detail(slug)` 예외 |
| 기존 도감 계약(개수·검색·필터) | DB 통합(기존) | `CatalogDatabaseIT` 전체 |

## 8. 검증 결과

- 2026-12-09 · 로컬(영문 경로로 복사, JDK 21) `gradlew test`: 102개 클래스, 테스트 441개 통과, 실패 0. 건너뜀 40개는 DB 연결 정보가 없는 로컬에서 건너뛰는 DB 통합 테스트이고, CI에서 실행된다.
- `CacheConfigTest` 7개 통과. 테스트가 실제로 결함을 잡는지 두 번 확인했다.
  - `@EnableCaching`을 빼면 "캐시됨" 테스트 5개가 실패한다.
  - 유저 레시피 검색의 `condition`, 상세의 `unless`, 게시판 수정의 `@CacheEvict`를 빼면 `communitySearchIsNotCached`·`communityDetailIsNotStored`·`boardsAreCachedUntilAdminChange` 3개가 실패한다.
- DB 통합 테스트(캐시가 켜진 전체 컨텍스트)는 PR CI에서 확인한다.
