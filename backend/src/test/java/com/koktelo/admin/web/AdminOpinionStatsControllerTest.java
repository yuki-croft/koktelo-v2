package com.koktelo.admin.web;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.opinion.OpinionDtos.BoardOpinions;
import com.koktelo.community.opinion.OpinionDtos.SentimentCount;
import com.koktelo.community.opinion.OpinionDtos.TopicPost;
import com.koktelo.community.opinion.OpinionDtos.TopicStat;
import com.koktelo.community.opinion.OpinionStatsService;
import com.koktelo.support.TestUsers;
import com.koktelo.support.WebSecurityTestSupport;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** /admin/community/opinions HTTP 계약: 권한, BoardOpinions 모양, 근거 글 목록(1-Pager 023). */
@WebMvcTest(AdminOpinionStatsController.class)
@WebSecurityTestSupport
class AdminOpinionStatsControllerTest {

    private static final KstDateRange RANGE = new KstDateRange(Instant.parse("2026-11-30T15:00:00Z"),
            Instant.parse("2026-12-04T15:00:00Z"));

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccessTokenIssuer accessTokenIssuer;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private OpinionStatsService statsService;

    private String member;
    private String admin;

    @BeforeEach
    void users() {
        TestUsers.active(userRepository, 7L, UserRole.MEMBER);
        TestUsers.active(userRepository, 8L, UserRole.ADMIN);
        member = "Bearer " + accessTokenIssuer.issue(7L, 0);
        admin = "Bearer " + accessTokenIssuer.issue(8L, 0);
    }

    @Test
    void memberIsForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/admin/community/opinions").header(HttpHeaders.AUTHORIZATION, member))
                .andExpect(status().isForbidden());
    }

    @Test
    void statisticsShape() throws Exception {
        given(statsService.statistics(RANGE)).willReturn(new BoardOpinions(10, 2, new SentimentCount(5, 3, 2),
                List.of(new TopicStat("31", "여름 무알코올", "가벼운 목테일 추천", 4, 3, 1, 0))));

        mockMvc.perform(get("/api/v1/admin/community/opinions").param("from", "2026-12-01").param("to", "2026-12-04")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPosts").value(10))
                .andExpect(jsonPath("$.unclassifiedCount").value(2))
                .andExpect(jsonPath("$.sentiment.negative").value(2))
                .andExpect(jsonPath("$.topics[0].id").value("31"))
                .andExpect(jsonPath("$.topics[0].positive").value(3));
    }

    @Test
    void topicPosts() throws Exception {
        given(statsService.topicPosts(31L, new KstDateRange(null, null), 0, 12)).willReturn(new PageResponse<>(
                List.of(new TopicPost("5", "free", "버진 모히토 후기", "검수", "positive", "2026-12-03T01:00:00Z")),
                0, 12, 1, 1));

        mockMvc.perform(get("/api/v1/admin/community/opinions/topics/31/posts").param("size", "12")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].sentiment").value("positive"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }
}
