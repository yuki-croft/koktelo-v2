package com.koktelo.community.service;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.common.config.CacheConfig;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.dto.CommunityResponses.BoardResponse;
import com.koktelo.community.dto.CommunityResponses.PostDetail;
import com.koktelo.community.dto.CommunityResponses.PostSummary;
import com.koktelo.community.repository.BoardRepository;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.PostViewerQuery;
import com.koktelo.community.service.PostMapper.ViewerState;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 게시판 · 글 조회. 숨김 · 삭제된 글은 어느 경로에서도 보이지 않는다(404). */
@Service
@Transactional(readOnly = true)
public class PostQueryService {

    private static final Sort LATEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
    private static final Sort POPULAR = Sort.by(Sort.Order.desc("likeCount"), Sort.Order.desc("createdAt"),
            Sort.Order.desc("id"));

    private final BoardRepository boardRepository;
    private final PostRepository postRepository;
    private final PostRecipeRepository recipeRepository;
    private final CocktailRepository cocktailRepository;
    private final PostViewerQuery viewerQuery;

    public PostQueryService(BoardRepository boardRepository, PostRepository postRepository,
            PostRecipeRepository recipeRepository, CocktailRepository cocktailRepository, PostViewerQuery viewerQuery) {
        this.boardRepository = boardRepository;
        this.postRepository = postRepository;
        this.recipeRepository = recipeRepository;
        this.cocktailRepository = cocktailRepository;
        this.viewerQuery = viewerQuery;
    }

    /** 운영자만 바꾸는 목록이라 캐시한다. 바꾸면 BoardAdminService가 비우고, 다른 인스턴스는 5분 뒤 만료된다(1-Pager 034). */
    @Cacheable(CacheConfig.BOARDS)
    public List<BoardResponse> boards() {
        return boardRepository.findAllByOrderBySortOrderAsc().stream()
                .map(BoardResponse::from)
                .toList();
    }

    public PageResponse<PostSummary> list(String boardKey, boolean popular, int page, int size) {
        Long boardId = boardRepository.findByKey(boardKey)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND)).getId();
        return summaries(postRepository.findVisibleByBoard(boardId,
                PageRequest.of(page, size, popular ? POPULAR : LATEST)));
    }

    public PageResponse<PostSummary> mine(Long userId, int page, int size) {
        return summaries(postRepository.findVisibleByAuthor(userId, PageRequest.of(page, size, LATEST)));
    }

    public PostDetail detail(Long postId, Long viewerId) {
        Post post = postRepository.findVisible(postId).orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND));
        PostRecipe recipe = recipeRepository.findDetail(postId).orElse(null);
        String catalogSlug = cocktailRepository.findByRecipePostId(postId).map(Cocktail::getSlug).orElse(null);
        return PostMapper.detail(post, recipe, catalogSlug, viewer(post, recipe, catalogSlug, viewerId));
    }

    private ViewerState viewer(Post post, PostRecipe recipe, String catalogSlug, Long viewerId) {
        if (viewerId == null) {
            return ViewerState.ANONYMOUS;
        }
        boolean owner = post.isWrittenBy(viewerId);
        boolean registrable = owner && recipe != null && catalogSlug == null
                && post.getBoard().isRecipe();
        return new ViewerState(viewerQuery.likedBy(post.getId(), viewerId),
                viewerQuery.recipeFavoritedBy(post.getId(), viewerId), owner, registrable);
    }

    private PageResponse<PostSummary> summaries(Page<Post> page) {
        List<Long> ids = page.getContent().stream().map(Post::getId).toList();
        Map<Long, String> catalogSlugs = ids.isEmpty() ? Map.of()
                : cocktailRepository.findAllByRecipePostIdIn(ids).stream()
                        .collect(Collectors.toMap(Cocktail::getRecipePostId, Cocktail::getSlug));
        return PageResponse.from(page, post -> PostMapper.summary(post, catalogSlugs.get(post.getId())));
    }
}
