package com.koktelo.community.opinion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.helpdesk.ai.AiReplyException;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** 여론 분류 응답 해석: 보낸 글 · 아는 화제만, 분위기 값 검사, JSON 앞뒤 설명 허용. */
class PostOpinionResultTest {

    private final ObjectMapper json = new ObjectMapper();

    @Test
    void keepsOnlySentPostsAndKnownTopics() {
        String content = "결과: {\"assignments\":["
                + "{\"postId\":1,\"topicIds\":[3,99],\"sentiment\":\"Positive\"},"
                + "{\"postId\":2,\"newTopics\":[{\"title\":\"진 비교\",\"summary\":\"\"}],\"sentiment\":\"angry\"},"
                + "{\"postId\":7,\"topicIds\":[3]},"
                + "{\"postId\":1,\"topicIds\":[3]},"
                + "{\"postId\":4,\"topicIds\":[99]}]} 끝";

        PostOpinionResult result = PostOpinionResult.parse(content, Set.of(1L, 2L, 4L), Set.of(3L), json);

        assertThat(result.assignments()).hasSize(2);
        assertThat(result.assignments().get(0).topicIds()).containsExactly(3L);
        assertThat(result.assignments().get(0).sentiment()).contains(Sentiment.POSITIVE);
        assertThat(result.assignments().get(1).newTopics().get(0).summary()).isEqualTo("진 비교");
        assertThat(result.assignments().get(1).sentiment()).isEqualTo(Optional.empty());
    }

    @Test
    void rejectsNonJson() {
        assertThatThrownBy(() -> PostOpinionResult.parse("모르겠어요", Set.of(1L), Set.of(), json))
                .isInstanceOf(AiReplyException.class);
    }
}
