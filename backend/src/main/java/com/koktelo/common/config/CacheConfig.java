package com.koktelo.common.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import java.util.List;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.cache.transaction.TransactionAwareCacheManagerProxy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 바뀌지 않는 조회 데이터의 메모리 캐시(1-Pager 034). 재료 · 카테고리 · 공식 칵테일은 마이그레이션으로만 바뀌고,
 * 게시판 목록은 운영자만 바꾼다. 유저 레시피 · 글 · 사용자 조회는 즉시 반영돼야 하므로 캐시하지 않는다.
 * 캐시는 인스턴스마다 따로이고 인스턴스가 꺼지면 사라진다. 그래서 바뀌는 데이터(게시판)는 만료를 짧게 둔다.
 */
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
        // 트랜잭션 안의 put · evict는 커밋 뒤에 적용한다. 게시판 수정이 롤백되면 캐시를 비우지 않는다.
        return new TransactionAwareCacheManagerProxy(caches);
    }

    /** 개수 상한은 검색어 조합이 많아져도 메모리가 늘지 않게 한다(공식 칵테일 597종, 재료 330종). */
    private static CaffeineCache cache(String name, long maxEntries, Duration ttl) {
        return new CaffeineCache(name, Caffeine.newBuilder().maximumSize(maxEntries).expireAfterWrite(ttl).build());
    }
}
