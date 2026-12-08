package com.koktelo.community.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Post;
import com.koktelo.community.dto.CommunityResponses.RecipeView;
import com.koktelo.community.dto.ModerationDtos.ReportSnapshot;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReportStore;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 게시글 신고 접수(1-Pager 008). 공개 글만, 자기 글 제외, 같은 글은 한 번만. 처리는 관리자가 한다. */
@Service
public class ReportService {

    private final PostRepository postRepository;
    private final PostRecipeRepository recipeRepository;
    private final ReportStore store;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public ReportService(PostRepository postRepository, PostRecipeRepository recipeRepository, ReportStore store,
            ObjectMapper objectMapper, Clock clock) {
        this.postRepository = postRepository;
        this.recipeRepository = recipeRepository;
        this.store = store;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    @Transactional
    public Long report(Long reporterId, Long postId, String reason) {
        Post post = postRepository.findVisible(postId).orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND));
        if (post.isWrittenBy(reporterId)) {
            throw new ApiException(ErrorCode.REPORT_OWN_POST);
        }
        RecipeView recipe = recipeRepository.findById(postId).map(PostMapper::recipe).orElse(null);
        Long mediaId = post.getImageMediaId();
        ReportSnapshot snapshot = new ReportSnapshot(post.getTitle(), post.getBody(),
                mediaId == null ? null : String.valueOf(mediaId), recipe, clock.instant().toString());
        return store.add(postId, reporterId, reason, toJson(snapshot), mediaId)
                .orElseThrow(() -> new ApiException(ErrorCode.REPORT_DUPLICATE));
    }

    private String toJson(ReportSnapshot snapshot) {
        try {
            return objectMapper.writeValueAsString(snapshot);
        } catch (JsonProcessingException error) {
            throw new IllegalStateException("신고 스냅샷을 기록할 수 없습니다.", error);
        }
    }
}
