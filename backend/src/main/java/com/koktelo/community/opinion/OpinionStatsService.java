package com.koktelo.community.opinion;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.opinion.OpinionDtos.BoardOpinions;
import com.koktelo.community.opinion.OpinionDtos.TopicPost;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 게시판 여론 통계와 화제별 근거 글(1-Pager 023). 민원 통계처럼 같은 기간(KstDateRange)을 쓴다. */
@Service
@Transactional(readOnly = true)
public class OpinionStatsService {

    private final OpinionStatsStore store;

    public OpinionStatsService(OpinionStatsStore store) {
        this.store = store;
    }

    public BoardOpinions statistics(KstDateRange range) {
        return new BoardOpinions(store.totalPosts(range.start(), range.end()),
                store.unclassified(range.start(), range.end()), store.sentiment(range.start(), range.end()),
                store.topics(range.start(), range.end()));
    }

    public PageResponse<TopicPost> topicPosts(Long topicId, KstDateRange range, int page, int size) {
        if (!store.topicExists(topicId)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        long total = store.topicPostCount(topicId, range.start(), range.end());
        List<TopicPost> items = total == 0 ? List.of()
                : store.topicPosts(topicId, range.start(), range.end(), (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }
}
