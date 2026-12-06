package com.koktelo.community.opinion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.community.opinion.PostOpinionStore.PendingPost;
import com.koktelo.helpdesk.ai.AiProperties;
import com.koktelo.helpdesk.ai.ExaoneClient;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

/** 여론 분류 묶음: 선점할 글이 없으면 AI를 부르지 않고, 결과를 저장하며, 실패해도 다음 묶음으로 넘어간다. */
class PostOpinionClassifierTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-06T03:00:00Z"), ZoneOffset.UTC);
    private final PostOpinionStore store = mock(PostOpinionStore.class);
    private final PostOpinionWriter writer = mock(PostOpinionWriter.class);
    private final ExaoneClient client = mock(ExaoneClient.class);
    private final AiProperties properties = mock(AiProperties.class);
    private final PostOpinionClassifier classifier =
            new PostOpinionClassifier(store, writer, client, properties, new ObjectMapper());

    @Test
    void nothingToClaimMeansNoAiCall() {
        when(properties.configured()).thenReturn(true);
        when(store.claim(any(), any(), anyInt(), anyInt())).thenReturn(List.of());

        assertThat(classifier.classifyBatches(3, CLOCK)).isZero();
        verify(client, never()).chat(any());
    }

    @Test
    void savesParsedResultAndStopsWhenEmpty() {
        when(properties.configured()).thenReturn(true);
        when(store.claim(any(), any(), anyInt(), anyInt()))
                .thenReturn(List.of(new PendingPost(1L, "자유", "버진 모히토", "맛있어요")), List.of());
        when(store.topicsForPrompt(anyInt())).thenReturn(List.of());
        when(client.chat(any())).thenReturn(
                "{\"assignments\":[{\"postId\":1,\"newTopics\":[{\"title\":\"무알코올\",\"summary\":\"추천\"}],"
                        + "\"sentiment\":\"positive\"}]}");

        assertThat(classifier.classifyBatches(3, CLOCK)).isEqualTo(1);
        verify(writer).apply(any(), any());
    }

    @Test
    void failureIsLoggedAndCountedAsClaimed() {
        when(properties.configured()).thenReturn(true);
        when(store.claim(any(), any(), anyInt(), anyInt()))
                .thenReturn(List.of(new PendingPost(1L, "자유", "제목", "본문")), List.of());
        when(client.chat(any())).thenReturn("JSON 아님");

        assertThat(classifier.classifyBatches(3, CLOCK)).isEqualTo(1);
        verify(writer, never()).apply(any(), any());
    }

    @Test
    void skipsWhenAiNotConfigured() {
        when(properties.configured()).thenReturn(false);
        assertThat(classifier.classifyBatches(3, CLOCK)).isZero();
        verify(store, never()).claim(any(), any(), anyInt(), anyInt());
    }
}
