package com.koktelo.community.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.PageDefaults;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.domain.Board;
import com.koktelo.community.dto.CommunityResponses.BoardResponse;
import com.koktelo.community.dto.CommunityResponses.IdResponse;
import com.koktelo.community.dto.CommunityResponses.PostDetail;
import com.koktelo.community.dto.CommunityResponses.PostSummary;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.service.CommunityCatalogService;
import com.koktelo.community.service.PostCommandService;
import com.koktelo.community.service.PostQueryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 COMMUNITY_AND_PUBLISHING 1단계(1-Pager 005). 읽기는 공개, 쓰기는 JWT, 수정 · 삭제 · 등록은 작성자만. */
@RestController
@RequestMapping("/api/v1")
public class PostController {

    private final PostQueryService queryService;
    private final PostCommandService commandService;
    private final CommunityCatalogService catalogService;

    public PostController(PostQueryService queryService, PostCommandService commandService,
            CommunityCatalogService catalogService) {
        this.queryService = queryService;
        this.commandService = commandService;
        this.catalogService = catalogService;
    }

    @GetMapping("/boards")
    public List<BoardResponse> boards() {
        return queryService.boards();
    }

    @GetMapping("/posts")
    public PageResponse<PostSummary> posts(@Valid @ModelAttribute PostListQuery query) {
        return queryService.list(query.boardOrDefault(), "popular".equals(query.sort()), query.pageOrDefault(),
                query.sizeOrDefault());
    }

    @GetMapping("/posts/{id}")
    public PostDetail post(@PathVariable Long id, @AuthenticationPrincipal AuthenticatedUser viewer) {
        return queryService.detail(id, viewer == null ? null : viewer.getId());
    }

    @PostMapping("/posts")
    public ResponseEntity<IdResponse> create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody PostInput input) {
        Long id = commandService.create(user.getId(), input);
        return ResponseEntity.created(URI.create("/api/v1/posts/" + id)).body(new IdResponse(String.valueOf(id)));
    }

    @PatchMapping("/posts/{id}")
    public IdResponse update(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id,
            @Valid @RequestBody PostInput input) {
        return new IdResponse(String.valueOf(commandService.update(user.getId(), id, input)));
    }

    @DeleteMapping("/posts/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        commandService.delete(user.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/posts/{id}/catalog")
    public ResponseEntity<Void> register(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        catalogService.register(user.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me/posts")
    public PageResponse<PostSummary> myPosts(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @ModelAttribute PostListQuery query) {
        return queryService.mine(user.getId(), query.pageOrDefault(), query.sizeOrDefault());
    }

    /** board(게시판 키, 기본 recipes) · sort(latest · popular) · page · size */
    public record PostListQuery(
            @Pattern(regexp = Board.KEY_PATTERN, message = "알 수 없는 게시판이에요.")
            String board,
            @Pattern(regexp = "latest|popular", message = "정렬은 latest 또는 popular예요.")
            String sort,
            @Min(value = 0, message = "page는 0 이상이어야 해요.")
            Integer page,
            @Min(value = 1, message = "size는 1 이상이어야 해요.")
            @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
            Integer size) {

        String boardOrDefault() {
            return board == null ? "recipes" : board;
        }

        int pageOrDefault() {
            return page == null ? 0 : page;
        }

        int sizeOrDefault() {
            return size == null ? PageDefaults.SIZE : size;
        }
    }
}
