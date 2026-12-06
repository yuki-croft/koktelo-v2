package com.koktelo.community.censor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.koktelo.helpdesk.ai.ExaoneClient;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** 2차 점검 회차: 실행권 선점, 규칙 필터 + AI 단어 가리기, 실패한 글은 뒤로 미루기. */
class CensorWorkerTest {

    private static final Instant NOW = Instant.parse("2026-12-06T06:00:00Z");
    private final CensorStore store = mock(CensorStore.class);
    private final ExaoneClient client = mock(ExaoneClient.class);
    private final CensorWorker worker = new CensorWorker(store, client, new ProfanityFilter(List.of("Royal Bitch")),
            Clock.fixed(NOW, ZoneOffset.UTC), new ReviewLimits(true, Duration.ofSeconds(240), 60));

    private static CensorStore.Snapshot snapshot(String body, String comment) {
        return new CensorStore.Snapshot(1L, NOW.minusSeconds(60), new CensorStore.Texts("제목", body, null, null),
                List.of(new CensorStore.CommentText(9L, comment, NOW.minusSeconds(30))));
    }

    @Test
    void skipsWhenAnotherServerIsRunning() {
        when(store.claimRun(any(), any())).thenReturn(false);

        assertThat(worker.run().ran()).isFalse();
        verify(store, never()).postsToReview(anyInt());
    }

    @Test
    void masksRuleAndAiWordsInPostAndComments() {
        when(store.claimRun(any(), any())).thenReturn(true);
        when(store.postsToReview(anyInt())).thenReturn(List.of(1L), List.of());
        CensorStore.Snapshot read = snapshot("시발 그리고 멍청이", "멍청이 tlqkf");
        when(store.snapshot(1L)).thenReturn(Optional.of(read));
        when(client.chat(any())).thenReturn("{\"words\": [\"멍청이\"]}");
        when(store.applyPost(any(), any(), any())).thenReturn(true);

        CensorWorker.Summary summary = worker.run();

        assertThat(summary).isEqualTo(new CensorWorker.Summary(true, 1, 1, 0));
        verify(store).applyPost(read, new CensorStore.Texts("제목", "** 그리고 ***", null, null), NOW);
        verify(store).applyComment(read.comments().get(0), "*** *****", NOW);
        verify(store).finishRun(NOW);
    }

    @Test
    void aiWordsInsideOriginalNamesAreNotMasked() {
        when(store.claimRun(any(), any())).thenReturn(true);
        when(store.postsToReview(anyInt())).thenReturn(List.of(1L), List.of());
        CensorStore.Snapshot read = snapshot("Royal Bitch 만들었어요", "좋아요");
        when(store.snapshot(1L)).thenReturn(Optional.of(read));
        when(client.chat(any())).thenReturn("{\"words\": [\"Bitch\"]}");
        when(store.applyPost(any(), any(), any())).thenReturn(true);

        assertThat(worker.run()).isEqualTo(new CensorWorker.Summary(true, 1, 0, 0));
        verify(store).applyPost(read, read.texts(), NOW);
    }

    @Test
    void postEditedDuringReviewIsLeftForNextRun() {
        when(store.claimRun(any(), any())).thenReturn(true);
        when(store.postsToReview(anyInt())).thenReturn(List.of(1L), List.of(1L));
        when(store.snapshot(1L)).thenReturn(Optional.of(snapshot("본문", "댓글")));
        when(client.chat(any())).thenReturn("{\"words\": []}");
        when(store.applyPost(any(), any(), any())).thenReturn(false);

        worker.run();

        verify(store).markTried(1L, NOW);
        verify(store, never()).applyComment(any(), any(), any());
    }

    @Test
    void failedPostIsPushedBackAndRunContinues() {
        when(store.claimRun(any(), any())).thenReturn(true);
        when(store.postsToReview(anyInt())).thenReturn(List.of(1L), List.of());
        when(store.snapshot(1L)).thenReturn(Optional.of(snapshot("본문", "댓글")));
        when(client.chat(any())).thenReturn("JSON 아님");

        assertThat(worker.run()).isEqualTo(new CensorWorker.Summary(true, 0, 0, 1));
        verify(store).markTried(eq(1L), any());
        verify(store, never()).applyPost(any(), any(), any());
        verify(store).finishRun(NOW);
    }
}
