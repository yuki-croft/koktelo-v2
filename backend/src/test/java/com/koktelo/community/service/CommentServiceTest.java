package com.koktelo.community.service;

import com.koktelo.community.censor.ProfanityFilter;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.koktelo.community.domain.Comment;
import com.koktelo.community.domain.Post;
import com.koktelo.community.repository.CommentRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReactionStore;
import com.koktelo.notification.repository.NotificationStore;
import com.koktelo.user.domain.User;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

/** 댓글 작성: 개수 증가, 다른 사람 글이면 글쓴이에게 알림, 자기 글이면 알림 없음, 알림 문구. */
@ExtendWith(MockitoExtension.class)
class CommentServiceTest {

    @Mock
    private PostRepository postRepository;

    @Mock
    private CommentRepository commentRepository;

    @Mock
    private ReactionStore reactions;

    @Mock
    private NotificationStore notifications;

    @Mock
    private AuthorLookup authors;

    /** 실제 사전을 쓰는 1차 욕설 필터(1-Pager 022) */
    @Spy
    private ProfanityFilter profanity = new ProfanityFilter();

    @InjectMocks
    private CommentService service;

    @Test
    void commentOnOthersPostNotifiesAuthor() {
        givenPostBy(20L);
        given(authors.nickname(7L)).willReturn("바텐더");

        service.create(7L, 5L, "정말 맛있어요");

        verify(reactions).incrementComments(5L);
        verify(notifications).add(20L, "comment", "새 댓글", "바텐더님: 정말 맛있어요", "/community/posts/5");
    }

    @Test
    void commentOnOwnPostDoesNotNotify() {
        givenPostBy(7L);

        service.create(7L, 5L, "보충 설명");

        verify(reactions).incrementComments(5L);
        verify(notifications, never()).add(anyLong(), anyString(), anyString(), anyString(), anyString());
    }

    @Test
    void descriptionKeepsFirst60CodePoints() {
        String description = CommentService.description("a", "가".repeat(59) + "🍸끝");

        assertThat(description).isEqualTo("a님: " + "가".repeat(59) + "🍸…");
        assertThat(CommentService.description("a", " 짧은\n댓글 ")).isEqualTo("a님: 짧은 댓글");
    }

    private void givenPostBy(Long authorId) {
        User author = Mockito.mock(User.class);
        Mockito.lenient().when(author.getId()).thenReturn(authorId);
        Post post = Mockito.mock(Post.class);
        given(post.isWrittenBy(7L)).willReturn(authorId.equals(7L));
        Mockito.lenient().when(post.getAuthor()).thenReturn(author);
        given(postRepository.findVisible(5L)).willReturn(Optional.of(post));
        given(authors.now()).willReturn(Instant.parse("2026-12-04T00:00:00Z"));
        Comment saved = Mockito.mock(Comment.class);
        given(commentRepository.save(any(Comment.class))).willReturn(saved);
    }
}
