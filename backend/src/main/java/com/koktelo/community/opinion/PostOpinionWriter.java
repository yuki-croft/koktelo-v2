package com.koktelo.community.opinion;

import com.koktelo.community.opinion.PostOpinionResult.Assignment;
import com.koktelo.community.opinion.PostOpinionResult.NewTopic;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** 여론 분류 결과 저장: 새 화제 생성 · 링크 · 분위기를 한 트랜잭션으로. 같은 묶음의 같은 제목 새 화제는 하나로 합친다. */
@Component
public class PostOpinionWriter {

    private final PostOpinionStore store;

    public PostOpinionWriter(PostOpinionStore store) {
        this.store = store;
    }

    /** 저장한 새 화제 수를 돌려준다. */
    @Transactional
    public int apply(PostOpinionResult result, Instant now) {
        Map<String, Long> created = new HashMap<>();
        for (Assignment assignment : result.assignments()) {
            assignment.topicIds().forEach(topicId -> store.link(assignment.postId(), topicId, now));
            for (NewTopic topic : assignment.newTopics()) {
                Long topicId = created.computeIfAbsent(topic.title(),
                        title -> store.createTopic(title, topic.summary(), now));
                store.link(assignment.postId(), topicId, now);
            }
            assignment.sentiment().ifPresent(sentiment -> store.saveSentiment(assignment.postId(), sentiment));
        }
        return created.size();
    }
}
