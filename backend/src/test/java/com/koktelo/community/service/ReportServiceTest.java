package com.koktelo.community.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Post;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReportStore;
import java.time.Clock;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private PostRepository postRepository;

    @Mock
    private ReportStore store;

    @Mock
    private PostRecipeRepository recipeRepository;

    private ReportService service;

    @BeforeEach
    void setUp() {
        service = new ReportService(postRepository, recipeRepository, store, new ObjectMapper(), Clock.systemUTC());
    }

    @Test
    void hiddenOrDeletedPostIs404() {
        given(postRepository.findVisible(5L)).willReturn(Optional.empty());

        assertError(() -> service.report(7L, 5L, "광고"), ErrorCode.POST_NOT_FOUND);
        verifyNoInteractions(store);
    }

    @Test
    void ownPostIsRejected() {
        visiblePostBy(7L);

        assertError(() -> service.report(7L, 5L, "광고"), ErrorCode.REPORT_OWN_POST);
        verifyNoInteractions(store);
    }

    @Test
    void secondReportIs409() {
        visiblePostBy(3L);
        given(store.add(eq(5L), eq(7L), eq("광고"), anyString(), eq(19L))).willReturn(Optional.empty());

        assertError(() -> service.report(7L, 5L, "광고"), ErrorCode.REPORT_DUPLICATE);
    }

    @Test
    void firstReportReturnsId() {
        visiblePostBy(3L);
        given(store.add(eq(5L), eq(7L), eq("광고"), anyString(), eq(19L))).willReturn(Optional.of(31L));

        assertThat(service.report(7L, 5L, "광고")).isEqualTo(31L);
    }

    private void visiblePostBy(Long authorId) {
        Post post = Mockito.mock(Post.class);
        given(post.isWrittenBy(7L)).willReturn(authorId.equals(7L));
        if (!authorId.equals(7L)) {
            given(post.getImageMediaId()).willReturn(19L);
        }
        given(postRepository.findVisible(5L)).willReturn(Optional.of(post));
    }

    private static void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(code));
    }
}
