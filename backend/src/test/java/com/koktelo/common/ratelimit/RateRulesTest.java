package com.koktelo.common.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** 규칙표 매칭: 메서드 · 경로가 맞는 첫 규칙. 읽기(GET)는 한도 대상이 아니다. */
class RateRulesTest {

    private static String rule(String method, String path) {
        return RateRules.find(method, path).map(RateRule::name).orElse("none");
    }

    @Test
    void matchesAuthAndWriteRoutes() {
        assertThat(rule("POST", "/api/v1/auth/login")).isEqualTo("login");
        assertThat(rule("POST", "/api/v1/uploads")).isEqualTo("upload");
        assertThat(rule("POST", "/api/v1/posts")).isEqualTo("post");
        assertThat(rule("POST", "/api/v1/posts/12/comments")).isEqualTo("comment");
    }

    @Test
    void aiChatStartAndMessagesShareOneRule() {
        assertThat(rule("POST", "/api/v1/support/chats")).isEqualTo("ai-chat");
        assertThat(rule("POST", "/api/v1/support/chats/5/messages")).isEqualTo("ai-chat");
        assertThat(rule("POST", "/api/v1/support/tickets")).isEqualTo("ticket");
    }

    @Test
    void readsAndOtherRoutesAreNotLimited() {
        assertThat(rule("GET", "/api/v1/auth/login")).isEqualTo("none");
        assertThat(rule("GET", "/api/v1/posts")).isEqualTo("none");
        assertThat(rule("PATCH", "/api/v1/posts/3")).isEqualTo("none");
        assertThat(rule("POST", "/api/v1/auth/logout")).isEqualTo("none");
    }
}
