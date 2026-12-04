package com.koktelo.helpdesk.service;

import com.koktelo.helpdesk.dto.ChatDtos.ChatMessage;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

/**
 * 운영팀에 넘길 대화록(1-Pager 014 §3). "사용자: … / AI 상담사: …" 형식이고, 문의 본문 한도(5000자) 안에
 * 최근 대화부터 담는다. 잘린 앞부분은 "(앞부분 생략)"으로 표시한다.
 */
final class ChatTranscript {

    static final int MAX_CODE_POINTS = 5000;
    static final String OMITTED = "(앞부분 생략)";
    private static final String GAP = "\n\n";

    private ChatTranscript() {
    }

    static String of(List<ChatMessage> messages) {
        int budget = MAX_CODE_POINTS - OMITTED.length() - GAP.length();
        Deque<String> kept = new ArrayDeque<>();
        int used = 0;
        boolean omitted = false;
        for (int i = messages.size() - 1; i >= 0; i--) {
            String block = label(messages.get(i).role()) + ": " + messages.get(i).content();
            int size = codePoints(block) + (kept.isEmpty() ? 0 : GAP.length());
            if (used + size > budget) {
                omitted = true;
                if (kept.isEmpty()) {
                    kept.addFirst(block.substring(0, block.offsetByCodePoints(0, budget)));
                }
                break;
            }
            kept.addFirst(block);
            used += size;
        }
        String body = String.join(GAP, kept);
        return omitted ? OMITTED + GAP + body : body;
    }

    private static String label(String role) {
        return "assistant".equals(role) ? "AI 상담사" : "사용자";
    }

    private static int codePoints(String text) {
        return text.codePointCount(0, text.length());
    }
}
