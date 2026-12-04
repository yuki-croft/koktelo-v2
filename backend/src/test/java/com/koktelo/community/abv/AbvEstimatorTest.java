package com.koktelo.community.abv;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.community.abv.AbvStore.Line;
import com.koktelo.helpdesk.ai.AiProperties;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ExaoneClient;
import java.math.BigDecimal;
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

/** 도수 계산 작업자: 선점한 경우에만 호출, 성공 저장, 실패 시 남은 시도에 따라 pending 유지 또는 failed. */
@ExtendWith(MockitoExtension.class)
class AbvEstimatorTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");
    private static final Duration LEASE = Duration.ofMinutes(5);
    private static final List<Line> LINES = List.of(
            new Line("진", "Gin", new BigDecimal("40"), new BigDecimal("45"), "ml"));

    @Mock
    private AbvStore store;

    @Mock
    private ExaoneClient client;

    private AbvEstimator estimator(boolean enabled) {
        AiProperties properties = new AiProperties("key", null, null, null, null, 3, LEASE, enabled);
        return new AbvEstimator(store, client, properties, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void skipsWhenNotClaimedOrDisabled() {
        given(store.claim(7L, NOW, LEASE, 3)).willReturn(Optional.empty());
        estimator(true).process(7L);
        estimator(false).onRequested(new AbvEstimateRequested(7L));

        verifyNoInteractions(client);
    }

    @Test
    void savesParsedAbv() {
        given(store.claim(7L, NOW, LEASE, 3)).willReturn(Optional.of(1));
        given(store.lines(7L)).willReturn(LINES);
        given(client.chat(anyList())).willReturn("{\"abv\": 22.53}");

        estimator(true).process(7L);

        verify(store).complete(7L, 1, new BigDecimal("22.5"), NOW);
    }

    @Test
    void unparsableAnswerStaysPendingUntilLastAttempt() {
        given(store.claim(7L, NOW, LEASE, 3)).willReturn(Optional.of(1), Optional.of(3));
        given(store.lines(7L)).willReturn(LINES);
        given(client.chat(anyList())).willReturn("모르겠어요");

        estimator(true).process(7L);
        verify(store, never()).fail(any(), anyInt(), any());

        estimator(true).process(7L);
        verify(store).fail(7L, 3, NOW);
    }

    @Test
    void nonRetryableFailureFailsImmediately() {
        given(store.claim(7L, NOW, LEASE, 3)).willReturn(Optional.of(1));
        given(store.lines(7L)).willReturn(LINES);
        given(client.chat(anyList())).willThrow(new AiReplyException("missing_api_key", false));

        estimator(true).process(7L);

        verify(store).fail(7L, 1, NOW);
        verify(store, never()).complete(any(), anyInt(), any(), any());
    }

    @Test
    void recipeWithoutLinesFails() {
        given(store.claim(7L, NOW, LEASE, 3)).willReturn(Optional.of(1));
        given(store.lines(7L)).willReturn(List.of());

        estimator(true).process(7L);

        verify(store).fail(7L, 1, NOW);
        verifyNoInteractions(client);
    }
}
