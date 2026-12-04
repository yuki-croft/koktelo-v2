package com.koktelo.helpdesk.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * 의견 그룹화 응답 해석(1-Pager 013 §3). 모델이 코드블록이나 설명을 섞어도 첫 '{'부터 마지막 '}'까지를 JSON으로 읽고,
 * 이번에 보낸 문의 · 프롬프트에 준 그룹 ID만 남긴다. 그룹이 하나도 없는 배정은 버린다(다음 주기에 다시 시도).
 */
public record OpinionResult(List<Assignment> assignments) {

    static final int TITLE_MAX = 120;
    static final int SUMMARY_MAX = 1000;

    public record Assignment(Long ticketId, Set<Long> groupIds, List<NewGroup> newGroups) {
    }

    public record NewGroup(String title, String summary) {
    }

    static OpinionResult parse(String content, Set<Long> sentTickets, Set<Long> knownGroups, ObjectMapper json) {
        JsonNode root = readJson(content, json);
        List<Assignment> assignments = new ArrayList<>();
        Set<Long> seenTickets = new LinkedHashSet<>();
        for (JsonNode node : root.path("assignments")) {
            long ticketId = node.path("ticketId").asLong(-1);
            if (!sentTickets.contains(ticketId) || !seenTickets.add(ticketId)) {
                continue;
            }
            Set<Long> groupIds = new LinkedHashSet<>();
            node.path("groupIds").forEach(id -> {
                if (id.canConvertToLong() && knownGroups.contains(id.asLong())) {
                    groupIds.add(id.asLong());
                }
            });
            List<NewGroup> newGroups = new ArrayList<>();
            node.path("newGroups").forEach(g -> newGroup(g).ifPresent(newGroups::add));
            if (!groupIds.isEmpty() || !newGroups.isEmpty()) {
                assignments.add(new Assignment(ticketId, groupIds, newGroups));
            }
        }
        return new OpinionResult(assignments);
    }

    private static JsonNode readJson(String content, ObjectMapper json) {
        int start = content.indexOf('{');
        int end = content.lastIndexOf('}');
        if (start < 0 || end <= start) {
            throw new AiReplyException("opinion_json_missing", true);
        }
        try {
            return json.readTree(content.substring(start, end + 1));
        } catch (JsonProcessingException e) {
            throw new AiReplyException("opinion_json_invalid", true);
        }
    }

    private static java.util.Optional<NewGroup> newGroup(JsonNode node) {
        String title = cut(node.path("title").asText("").strip(), TITLE_MAX);
        if (title.isEmpty()) {
            return java.util.Optional.empty();
        }
        String summary = cut(node.path("summary").asText("").strip(), SUMMARY_MAX);
        return java.util.Optional.of(new NewGroup(title, summary.isEmpty() ? title : summary));
    }

    private static String cut(String text, int maxCodePoints) {
        if (text.codePointCount(0, text.length()) <= maxCodePoints) {
            return text;
        }
        return text.substring(0, text.offsetByCodePoints(0, maxCodePoints));
    }
}
