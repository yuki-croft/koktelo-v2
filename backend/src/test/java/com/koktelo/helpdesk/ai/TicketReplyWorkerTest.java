package com.koktelo.helpdesk.ai;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.helpdesk.repository.TicketAiStore;
import com.koktelo.helpdesk.repository.TicketAiStore.Claim;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** 자동 답변 작업자: 선점한 경우에만 호출, 성공 저장, 실패 시 남은 시도에 따라 pending 유지 또는 failed. */
@ExtendWith(MockitoExtension.class)
class TicketReplyWorkerTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");
    private static final Duration LEASE = Duration.ofMinutes(2);

    @Mock
    private TicketAiStore store;

    @Mock
    private TicketReplyWriter writer;

    @Mock
    private ExaoneClient client;

    private TicketReplyWorker worker(boolean enabled) {
        AiProperties properties = new AiProperties("key", null, null, null, null, 3, LEASE, enabled);
        return new TicketReplyWorker(store, writer, client, properties, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void skipsWhenAnotherWorkerHoldsTheTicket() {
        given(store.claim(12L, NOW, LEASE, 3)).willReturn(Optional.empty());

        worker(true).process(12L);

        verifyNoInteractions(client, writer);
    }

    @Test
    void savesReplyOnSuccess() {
        Claim claim = claim(1);
        given(store.claim(12L, NOW, LEASE, 3)).willReturn(Optional.of(claim));
        given(client.reply("제목", "내용")).willReturn("답변");

        worker(true).process(12L);

        verify(writer).complete(claim, "답변", NOW);
    }

    @Test
    void retryableFailureKeepsPendingUntilLastAttempt() {
        given(store.claim(12L, NOW, LEASE, 3)).willReturn(Optional.of(claim(1)));
        willThrow(new AiReplyException("timeout", true)).given(client).reply("제목", "내용");

        worker(true).process(12L);

        verify(writer, never()).fail(any(), any());
    }

    @Test
    void lastAttemptFailureMarksFailed() {
        given(store.claim(12L, NOW, LEASE, 3)).willReturn(Optional.of(claim(3)));
        willThrow(new IllegalStateException("boom")).given(client).reply("제목", "내용");

        worker(true).process(12L);

        verify(writer).fail(12L, NOW);
    }

    @Test
    void missingKeyFailsImmediately() {
        given(store.claim(12L, NOW, LEASE, 3)).willReturn(Optional.of(claim(1)));
        willThrow(new AiReplyException("no key", false)).given(client).reply("제목", "내용");

        worker(true).process(12L);

        verify(writer).fail(12L, NOW);
    }

    @Test
    void disabledWorkerDoesNothing() {
        TicketReplyWorker disabled = worker(false);

        disabled.onTicketCreated(new TicketCreatedEvent(12L));
        disabled.sweep();

        verifyNoInteractions(store, client, writer);
    }

    @Test
    void sweepCleansExhaustedAndRetriesPending() {
        given(store.failExhausted(NOW, LEASE, 3)).willReturn(1);
        given(store.retryable(NOW, LEASE, 3, TicketReplyWorker.SWEEP_BATCH)).willReturn(List.of(12L));
        given(store.claim(12L, NOW, LEASE, 3)).willReturn(Optional.empty());

        worker(true).sweep();

        verify(store).claim(12L, NOW, LEASE, 3);
    }

    private static Claim claim(int attempt) {
        return new Claim(12L, 7L, "제목", "내용", attempt);
    }
}
