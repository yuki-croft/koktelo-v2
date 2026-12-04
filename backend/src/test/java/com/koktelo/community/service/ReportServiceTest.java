package com.koktelo.community.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Post;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReportStore;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private PostRepository postRepository;

    @Mock
    private ReportStore store;

    @InjectMocks
    private ReportService service;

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
        given(store.add(5L, 7L, "광고")).willReturn(Optional.empty());

        assertError(() -> service.report(7L, 5L, "광고"), ErrorCode.REPORT_DUPLICATE);
    }

    @Test
    void firstReportReturnsId() {
        visiblePostBy(3L);
        given(store.add(5L, 7L, "광고")).willReturn(Optional.of(31L));

        assertThat(service.report(7L, 5L, "광고")).isEqualTo(31L);
    }

    private void visiblePostBy(Long authorId) {
        Post post = Mockito.mock(Post.class);
        given(post.isWrittenBy(7L)).willReturn(authorId.equals(7L));
        given(postRepository.findVisible(5L)).willReturn(Optional.of(post));
    }

    private static void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(code));
    }
}
