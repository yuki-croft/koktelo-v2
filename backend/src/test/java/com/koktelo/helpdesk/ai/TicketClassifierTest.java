package com.koktelo.helpdesk.ai;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.helpdesk.repository.OpinionStore;
import com.koktelo.helpdesk.repository.OpinionStore.GroupRef;
import com.koktelo.helpdesk.repository.OpinionStore.PendingTicket;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** 분류기: 꺼짐 · 키 없음이면 쉼, 선점 0건이면 호출 안 함, 성공 저장, 실패 시 저장 없음. */
@ExtendWith(MockitoExtension.class)
class TicketClassifierTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private OpinionStore store;

    @Mock
    private OpinionWriter writer;

    @Mock
    private ExaoneClient client;

    private TicketClassifier classifier(String key, boolean enabled) {
        AiProperties properties = new AiProperties(key, null, null, null, null, 3, null, enabled);
        return new TicketClassifier(store, writer, client, properties, new ObjectMapper(),
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void restsWhenDisabledOrKeyMissing() {
        classifier("key", false).classify();
        classifier(" ", true).classify();

        verifyNoInteractions(store, client, writer);
    }

    @Test
    void nothingClaimedMeansNoCall() {
        given(store.claim(NOW, TicketClassifier.LEASE, 3, TicketClassifier.BATCH)).willReturn(List.of());

        classifier("key", true).classify();

        verifyNoInteractions(client, writer);
    }

    @Test
    void savesParsedAssignments() {
        given(store.claim(NOW, TicketClassifier.LEASE, 3, TicketClassifier.BATCH))
                .willReturn(List.of(new PendingTicket(10L, "앱 오류", "튕겨요")));
        given(store.groupsForPrompt(TicketClassifier.PROMPT_GROUPS))
                .willReturn(List.of(new GroupRef(3L, "앱 안정성", "앱이 꺼짐")));
        given(client.chat(anyList())).willReturn("{\"assignments\":[{\"ticketId\":10,\"groupIds\":[3]}]}");

        classifier("key", true).classify();

        ArgumentCaptor<OpinionResult> saved = ArgumentCaptor.forClass(OpinionResult.class);
        verify(writer).apply(saved.capture(), org.mockito.ArgumentMatchers.eq(NOW));
        org.assertj.core.api.Assertions.assertThat(saved.getValue().assignments()).hasSize(1);
    }

    @Test
    void failedCallSavesNothing() {
        given(store.claim(NOW, TicketClassifier.LEASE, 3, TicketClassifier.BATCH))
                .willReturn(List.of(new PendingTicket(10L, "앱 오류", "튕겨요")));
        given(store.groupsForPrompt(TicketClassifier.PROMPT_GROUPS)).willReturn(List.of());
        willThrow(new AiReplyException("timeout", true)).given(client).chat(anyList());

        classifier("key", true).classify();

        verify(writer, never()).apply(any(), any());
    }
}
