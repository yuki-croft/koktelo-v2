package com.koktelo.favorite;

import static org.assertj.core.api.Assertions.assertThat;

import com.koktelo.auth.service.AuthService;
import com.koktelo.favorite.dto.FavoriteSummary;
import com.koktelo.favorite.service.FavoriteService;
import com.koktelo.user.domain.User;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** 실제 SQL(ON CONFLICT · UNION ALL · IN)로 즐겨찾기 → 목록 · isFavorite → 해제를 확인한다. V2 시드의 mojito를 쓴다. */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class FavoriteDatabaseIT {

    @Autowired
    private AuthService authService;

    @Autowired
    private FavoriteService favoriteService;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void addTwiceListThenRemoveTwice() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User user = authService.signup("fav-" + suffix + "@example.com", "fv_" + suffix, "secret123");

        favoriteService.addCocktail(user.getId(), "mojito");
        favoriteService.addCocktail(user.getId(), "mojito");

        var page = favoriteService.list(user.getId(), 0, 20);
        assertThat(page.totalElements()).isEqualTo(1);
        assertThat(page.items()).containsExactly(FavoriteSummary.cocktail("mojito", "모히토",
                ((FavoriteSummary.Cocktail) page.items().get(0)).imageUrl()));
        assertThat(favoriteService.favoriteSlugs(user.getId(), List.of("mojito", "negroni"))).containsExactly("mojito");

        favoriteService.removeCocktail(user.getId(), "mojito");
        favoriteService.removeCocktail(user.getId(), "mojito");
        assertThat(favoriteService.list(user.getId(), 0, 20).totalElements()).isZero();
    }
}
