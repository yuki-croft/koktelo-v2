package com.koktelo.community.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.domain.PostRecipe.RecipeContent;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.abv.AbvEstimateRequested;
import com.koktelo.community.censor.CensorRequested;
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
    private final ApplicationEventPublisher events;

    public PostCommandService(PostRepository postRepository, PostRecipeRepository recipeRepository,
            PostInputResolver resolver, CommunityCatalogService catalogService, AuthorLookup authors,
            ApplicationEventPublisher events) {
        this.events = events;
        this.postRepository = postRepository;
        this.recipeRepository = recipeRepository;
        this.resolver = resolver;
        this.catalogService = catalogService;
        this.authors = authors;
    }

    public Long create(Long userId, PostInput input) {
        Board board = resolver.board(input.board());
        if (!board.isEnabled()) {
            throw new ApiException(ErrorCode.BOARD_CLOSED);
        }
        RecipeContent recipe = resolver.recipe(board, input.recipe());
        Post post = postRepository.save(
                Post.write(board, authors.reference(userId), resolver.content(input, userId), authors.now()));
        if (recipe != null) {
            requestAiWork(recipeRepository.save(PostRecipe.of(post.getId(), recipe)));
        }
        return post.getId();
    }

    public Long update(Long userId, Long postId, PostInput input) {
        Post post = ownedVisible(userId, postId);
        if (!post.getBoard().getKey().equals(input.board())) {
            throw new ApiException(ErrorCode.BOARD_IMMUTABLE);
        }
        RecipeContent recipe = resolver.recipe(post.getBoard(), input.recipe());
        post.edit(resolver.content(input, userId), authors.now());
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
     * 커밋 뒤 EXAONE 작업을 맡긴다: 도수를 비워 둔 레시피는 도수 계산(AbvEstimator, 1-Pager 017),
     * 레시피 글은 모두 욕설 검사(CensorWorker, 1-Pager 018).
     */
    private void requestAiWork(PostRecipe recipe) {
        if (recipe.isAbvPending()) {
            events.publishEvent(new AbvEstimateRequested(recipe.getPostId()));
        }
        if (recipe.isCensorPending()) {
            events.publishEvent(new CensorRequested(recipe.getPostId()));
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
