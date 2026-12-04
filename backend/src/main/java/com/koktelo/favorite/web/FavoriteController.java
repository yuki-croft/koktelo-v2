package com.koktelo.favorite.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.PageDefaults;
import com.koktelo.common.web.PageResponse;
import com.koktelo.favorite.dto.FavoriteSummary;
import com.koktelo.favorite.service.FavoriteService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 /me/favorites(JWT). 본문 없는 성공은 204(계약 success_payload). */
@RestController
@RequestMapping("/api/v1/me/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    public PageResponse<FavoriteSummary> list(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @ModelAttribute PageQuery query) {
        return favoriteService.list(user.getId(), query.pageOrDefault(), query.sizeOrDefault());
    }

    @PutMapping("/{slug}")
    public ResponseEntity<Void> add(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable String slug) {
        favoriteService.addCocktail(user.getId(), slug);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{slug}")
    public ResponseEntity<Void> remove(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable String slug) {
        favoriteService.removeCocktail(user.getId(), slug);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/recipes/{postId}")
    public ResponseEntity<Void> addRecipe(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long postId) {
        favoriteService.addRecipe(user.getId(), postId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/recipes/{postId}")
    public ResponseEntity<Void> removeRecipe(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long postId) {
        favoriteService.removeRecipe(user.getId(), postId);
        return ResponseEntity.noContent().build();
    }

    /** page · size 쿼리(도감 목록과 같은 기본값 · 상한). */
    public record PageQuery(
            @Min(value = 0, message = "page는 0 이상이어야 해요.")
            Integer page,
            @Min(value = 1, message = "size는 1 이상이어야 해요.")
            @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
            Integer size) {

        int pageOrDefault() {
            return page == null ? 0 : page;
        }

        int sizeOrDefault() {
            return size == null ? PageDefaults.SIZE : size;
        }
    }
}
