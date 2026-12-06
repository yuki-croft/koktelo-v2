package com.koktelo.community.opinion;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.helpdesk.ai.AiReplyException;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * 여론 분류 응답 해석(1-Pager 023). 첫 '{'부터 마지막 '}'까지를 JSON으로 읽고, 이번에 보낸 글 · 프롬프트에 준 화제 ID만 남긴다.
 * 화제가 하나도 없는 배정은 버린다(다음 주기에 다시 시도). 분위기가 이상한 값이면 비워 둔다.
 */
public record PostOpinionResult(List<Assignment> assignments) {

    static final int TITLE_MAX = 120;
    static final int SUMMARY_MAX = 1000;

    public record Assignment(Long postId, Set<Long> topicIds, List<NewTopic> newTopics, Optional<Sentiment> sentiment) {
    }

    public record NewTopic(String title, String summary) {
    }

    static PostOpinionResult parse(String content, Set<Long> sentPosts, Set<Long> knownTopics, ObjectMapper json) {
        List<Assignment> assignments = new ArrayList<>();
        Set<Long> seen = new LinkedHashSet<>();
        for (JsonNode node : readJson(content, json).path("assignments")) {
            long postId = node.path("postId").asLong(-1);
            if (!sentPosts.contains(postId) || !seen.add(postId)) {
                continue;
            }
            Set<Long> topicIds = new LinkedHashSet<>();
            node.path("topicIds").forEach(id -> {
                if (id.canConvertToLong() && knownTopics.contains(id.asLong())) {
                    topicIds.add(id.asLong());
                }
            });
            List<NewTopic> newTopics = new ArrayList<>();
            node.path("newTopics").forEach(t -> newTopic(t).ifPresent(newTopics::add));
            if (!topicIds.isEmpty() || !newTopics.isEmpty()) {
                assignments.add(new Assignment(postId, topicIds, newTopics,
                        Sentiment.parse(node.path("sentiment").asText(null))));
            }
        }
        return new PostOpinionResult(assignments);
    }

    private static JsonNode readJson(String content, ObjectMapper json) {
        int start = content == null ? -1 : content.indexOf('{');
        int end = content == null ? -1 : content.lastIndexOf('}');
        if (start < 0 || end <= start) {
            throw new AiReplyException("board_opinion_json_missing", true);
        }
        try {
            return json.readTree(content.substring(start, end + 1));
        } catch (JsonProcessingException e) {
            throw new AiReplyException("board_opinion_json_invalid", true);
        }
    }

    private static Optional<NewTopic> newTopic(JsonNode node) {
        String title = cut(node.path("title").asText("").strip(), TITLE_MAX);
        if (title.isEmpty()) {
            return Optional.empty();
        }
        String summary = cut(node.path("summary").asText("").strip(), SUMMARY_MAX);
        return Optional.of(new NewTopic(title, summary.isEmpty() ? title : summary));
    }

    private static String cut(String text, int maxCodePoints) {
        if (text.codePointCount(0, text.length()) <= maxCodePoints) {
            return text;
        }
        return text.substring(0, text.offsetByCodePoints(0, maxCodePoints));
    }
}
