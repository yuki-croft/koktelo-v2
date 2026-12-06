package com.koktelo.community.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** 레시피 게시판 새 글은 바로 유저 도감에 올라가고(1-Pager 024), 일반 게시판 · 이미 등록된 글은 그대로다. */
class CommunityCatalogAutoTest {

    private final CocktailRepository cocktails = mock(CocktailRepository.class);
    private final CommunityCatalogService service = new CommunityCatalogService(mock(PostRepository.class),
            mock(PostRecipeRepository.class), cocktails);

    private static Post post(boolean recipeBoard) {
        Board board = mock(Board.class);
        when(board.isRecipe()).thenReturn(recipeBoard);
        Post post = mock(Post.class);
        when(post.getBoard()).thenReturn(board);
        when(post.getId()).thenReturn(9L);
        return post;
    }

    @Test
    void recipeBoardPostIsRegistered() {
        when(cocktails.findByRecipePostId(9L)).thenReturn(Optional.empty());
        service.registerNew(post(true), mock(PostRecipe.class));
        verify(cocktails).saveAndFlush(any(Cocktail.class));
    }

    @Test
    void generalBoardOrAlreadyRegisteredIsLeftAlone() {
        service.registerNew(post(false), mock(PostRecipe.class));
        when(cocktails.findByRecipePostId(9L)).thenReturn(Optional.of(mock(Cocktail.class)));
        service.registerNew(post(true), mock(PostRecipe.class));
        verify(cocktails, never()).saveAndFlush(any());
    }
}
