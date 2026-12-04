package com.koktelo.helpdesk.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.koktelo.helpdesk.ai.OpinionResult.Assignment;
import com.koktelo.helpdesk.ai.OpinionResult.NewGroup;
import com.koktelo.helpdesk.repository.OpinionStore;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class OpinionWriterTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private OpinionStore store;

    @InjectMocks
    private OpinionWriter writer;

    @Test
    void sameNewTitleInOneBatchCreatesOneGroup() {
        given(store.createGroup("앱 오류", "앱이 꺼짐", NOW)).willReturn(50L);
        OpinionResult result = new OpinionResult(List.of(
                new Assignment(10L, Set.of(3L), List.of(new NewGroup("앱 오류", "앱이 꺼짐"))),
                new Assignment(11L, Set.of(), List.of(new NewGroup("앱 오류", "다른 요약")))));

        assertThat(writer.apply(result, NOW)).isEqualTo(1);

        verify(store, times(1)).createGroup("앱 오류", "앱이 꺼짐", NOW);
        verify(store).link(10L, 3L, NOW);
        verify(store).link(10L, 50L, NOW);
        verify(store).link(11L, 50L, NOW);
    }
}
