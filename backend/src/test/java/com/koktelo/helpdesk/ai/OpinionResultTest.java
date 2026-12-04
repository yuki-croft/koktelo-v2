package com.koktelo.helpdesk.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.helpdesk.ai.OpinionResult.Assignment;
import com.koktelo.helpdesk.ai.OpinionResult.NewGroup;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** 그룹화 응답 해석: 코드블록 · 설명 섞임, 모르는 ID 무시, 새 그룹 정리, 깨진 JSON(1-Pager 013 §3). */
class OpinionResultTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    @Test
    void readsJsonInsideCodeFenceAndKeepsOnlyKnownIds() {
        String content = """
                분류 결과입니다.
                ```json
                {"assignments":[
                  {"ticketId":10,"groupIds":[3,99],"newGroups":[]},
                  {"ticketId":11,"groupIds":[],"newGroups":[{"title":" 앱 오류 ","summary":""}]},
                  {"ticketId":77,"groupIds":[3]},
                  {"ticketId":12,"groupIds":["x"],"newGroups":[{"title":"  "}]},
                  {"ticketId":10,"groupIds":[4]}
                ]}
                ```
                """;

        OpinionResult result = OpinionResult.parse(content, Set.of(10L, 11L, 12L), Set.of(3L, 4L), JSON);

        assertThat(result.assignments()).containsExactly(
                new Assignment(10L, Set.of(3L), List.of()),
                new Assignment(11L, Set.of(), List.of(new NewGroup("앱 오류", "앱 오류"))));
    }

    @Test
    void longTitleIsCut() {
        String title = "가".repeat(OpinionResult.TITLE_MAX + 10);
        String content = "{\"assignments\":[{\"ticketId\":1,\"newGroups\":[{\"title\":\"" + title
                + "\",\"summary\":\"요약\"}]}]}";

        NewGroup group = OpinionResult.parse(content, Set.of(1L), Set.of(), JSON).assignments().get(0).newGroups().get(0);

        assertThat(group.title()).hasSize(OpinionResult.TITLE_MAX);
    }

    @Test
    void brokenOrMissingJsonFails() {
        assertThatThrownBy(() -> OpinionResult.parse("그룹을 만들 수 없어요", Set.of(1L), Set.of(), JSON))
                .isInstanceOf(AiReplyException.class);
        assertThatThrownBy(() -> OpinionResult.parse("{\"assignments\": [", Set.of(1L), Set.of(), JSON))
                .isInstanceOf(AiReplyException.class);
    }
}
