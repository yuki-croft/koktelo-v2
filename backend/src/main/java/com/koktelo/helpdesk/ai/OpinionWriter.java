package com.koktelo.helpdesk.ai;

import com.koktelo.helpdesk.ai.OpinionResult.Assignment;
import com.koktelo.helpdesk.ai.OpinionResult.NewGroup;
import com.koktelo.helpdesk.repository.OpinionStore;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** 그룹화 결과 저장: 새 그룹 생성과 링크를 한 트랜잭션으로 한다. 같은 묶음의 같은 제목 새 그룹은 하나로 합친다. */
@Component
public class OpinionWriter {

    private final OpinionStore store;

    public OpinionWriter(OpinionStore store) {
        this.store = store;
    }

    /** 저장한 새 그룹 수를 돌려준다. */
    @Transactional
    public int apply(OpinionResult result, Instant now) {
        Map<String, Long> created = new HashMap<>();
        for (Assignment assignment : result.assignments()) {
            assignment.groupIds().forEach(groupId -> store.link(assignment.ticketId(), groupId, now));
            for (NewGroup group : assignment.newGroups()) {
                Long groupId = created.computeIfAbsent(group.title(),
                        title -> store.createGroup(title, group.summary(), now));
                store.link(assignment.ticketId(), groupId, now);
            }
        }
        return created.size();
    }
}
