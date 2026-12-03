package com.koktelo.favorite.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.favorite.dto.FavoriteSummary;
import com.koktelo.favorite.repository.FavoriteStore;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class FavoriteServiceTest {

    @Mock
    private FavoriteStore store;

    @Mock
    private CocktailRepository cocktailRepository;

    @InjectMocks
    private FavoriteService service;

    @Test
    void addsOnlyOfficialCocktails() {
        given(cocktailRepository.findIdBySlugAndSource("mojito", CocktailSource.OFFICIAL)).willReturn(Optional.of(3L));
        given(cocktailRepository.findIdBySlugAndSource("u-1", CocktailSource.OFFICIAL)).willReturn(Optional.empty());

        service.addCocktail(7L, "mojito");

        verify(store).addCocktail(7L, 3L);
        assertThatThrownBy(() -> service.addCocktail(7L, "u-1"))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.COCKTAIL_NOT_FOUND);
    }

    @Test
    void listComputesPagesAndSkipsQueryWhenEmpty() {
        given(store.count(7L)).willReturn(0L);
        assertThat(service.list(7L, 0, 20).totalPages()).isZero();
        verify(store, never()).page(anyLong(), anyLong(), anyInt());

        given(store.count(8L)).willReturn(41L);
        given(store.page(8L, 40L, 20)).willReturn(List.of(FavoriteSummary.cocktail("mojito", "모히토", null)));
        var page = service.list(8L, 2, 20);
        assertThat(page.totalPages()).isEqualTo(3);
        assertThat(page.items()).hasSize(1);
    }

    @Test
    void anonymousViewerHasNoFavorites() {
        assertThat(service.favoriteSlugs(null, List.of("mojito"))).isEmpty();
        verifyNoInteractions(store);
    }
}
