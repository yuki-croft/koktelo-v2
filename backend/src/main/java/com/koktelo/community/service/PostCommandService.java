package com.koktelo.community.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.Post.PostContent;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.domain.PostRecipe.RecipeContent;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.abv.AbvEstimateRequested;
import com.koktelo.media.MediaService;
import java.util.Objects;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 글 작성 · 수정 · 삭제(작성자만). 레시피와 등록된 도감 요약을 같은 트랜잭션에서 맞춘다. */
@Service
@Transactional
public class PostCommandService {

    private final PostRepository postRepository;
    private final PostRecipeRepository recipeRepository;
    private final PostInputResolver resolver;
    private final CommunityCatalogService catalogService;
    private final AuthorLookup authors;
    private final MediaService media;
    private final ApplicationEventPublisher events;

    public PostCommandService(PostRepository postRepository, PostRecipeRepository recipeRepository,
            PostInputResolver resolver, CommunityCatalogService catalogService, AuthorLookup authors,
            ApplicationEventPublisher events, MediaService media) {
        this.events = events;
        this.postRepository = postRepository;
        this.recipeRepository = recipeRepository;
        this.resolver = resolver;
        this.catalogService = catalogService;
        this.authors = authors;
        this.media = media;
    }

    public Long create(Long userId, PostInput input) {
        Board board = resolver.board(input.board());
        if (!board.isEnabled()) {
            throw new ApiException(ErrorCode.BOARD_CLOSED);
        }
        RecipeContent recipe = resolver.recipe(board, input.recipe());
        PostContent content = resolver.content(input);
        if (content.imageMediaId() != null) {
            media.attachToPost(content.imageMediaId(), userId);
        }
        Post post = postRepository.save(
                Post.write(board, authors.reference(userId), content, authors.now()));
        if (recipe != null) {
            PostRecipe saved = recipeRepository.save(PostRecipe.of(post.getId(), recipe));
            catalogService.registerNew(post, saved);
            requestAiWork(saved);
        }
        return post.getId();
    }

    public Long update(Long userId, Long postId, PostInput input) {
        Post post = ownedVisible(userId, postId);
        if (!post.getBoard().getKey().equals(input.board())) {
            throw new ApiException(ErrorCode.BOARD_IMMUTABLE);
        }
        RecipeContent recipe = resolver.recipe(post.getBoard(), input.recipe());
        PostContent content = resolver.content(input);
        Long previous = post.getImageMediaId();
        Long next = content.imageMediaId();
        if (!Objects.equals(previous, next)) {
            if (next != null) {
                media.attachToPost(next, userId);
            }
            if (previous != null) {
                media.detachFromPost(previous);
            }
        }
        post.edit(content, authors.now());
        if (recipe != null) {
            PostRecipe saved = recipeRepository.findById(postId)
                    .map(existing -> {
                        existing.replace(recipe);
                        return existing;
                    })
                    .orElseGet(() -> recipeRepository.save(PostRecipe.of(postId, recipe)));
            catalogService.syncIfRegistered(saved);
            requestAiWork(saved);
        }
        return post.getId();
    }

    /**
     * 커밋 뒤 도수를 비워 둔 레시피의 도수 계산을 맡긴다(AbvEstimator, 1-Pager 017).
     * 욕설은 저장 전 규칙 필터와 하루 2번 AI 점검(CensorWorker)이 맡는다(1-Pager 022).
     */
    private void requestAiWork(PostRecipe recipe) {
        if (recipe.isAbvPending()) {
            events.publishEvent(new AbvEstimateRequested(recipe.getPostId()));
        }
    }

    public void delete(Long userId, Long postId) {
        ownedVisible(userId, postId).delete(authors.now());
    }

    private Post ownedVisible(Long userId, Long postId) {
        Post post = postRepository.findVisible(postId).orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND));
        if (!post.isWrittenBy(userId)) {
            throw new ApiException(ErrorCode.FORBIDDEN);
        }
        return post;
    }
}
