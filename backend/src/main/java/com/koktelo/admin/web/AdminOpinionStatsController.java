package com.koktelo.admin.web;

import com.koktelo.admin.web.AdminSupportStatsController.StatsQuery;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.opinion.OpinionDtos.BoardOpinions;
import com.koktelo.community.opinion.OpinionDtos.TopicPost;
import com.koktelo.community.opinion.OpinionStatsService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 게시판 여론 통계(관리자 · 마스터, 1-Pager 023). 기간 · 페이지 규칙은 민원 통계와 같다. */
@RestController
@RequestMapping("/api/v1/admin/community/opinions")
public class AdminOpinionStatsController {

    private final OpinionStatsService statsService;

    public AdminOpinionStatsController(OpinionStatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping
    public BoardOpinions statistics(@Valid @ModelAttribute StatsQuery query) {
        return statsService.statistics(KstDateRange.of(query.from(), query.to()));
    }

    @GetMapping("/topics/{id}/posts")
    public PageResponse<TopicPost> topicPosts(@PathVariable Long id, @Valid @ModelAttribute StatsQuery query) {
        return statsService.topicPosts(id, KstDateRange.of(query.from(), query.to()), query.pageOrDefault(),
                query.sizeOrDefault());
    }
}
