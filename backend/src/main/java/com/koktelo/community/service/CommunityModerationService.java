package com.koktelo.community.service;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.catalog.repository.LikePattern;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.domain.Post;
import com.koktelo.community.dto.ModerationDtos.AdminReport;
import com.koktelo.community.dto.ModerationDtos.ManagedPost;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReportStore;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 관리자 글 숨김 · 신고 처리(1-Pager 010). 숨김은 글의 hidden 하나로 공개 목록 · 상세 · 연결 유저 도감에 함께 반영된다.
 * 신고를 조치(actioned)하면 같은 트랜잭션에서 글도 숨긴다(§2B).
 */
@Service
public class CommunityModerationService {

    private static final Sort LATEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));

    private final PostRepository postRepository;
    private final CocktailRepository cocktailRepository;
    private final ReportStore reportStore;
    private final Clock clock;

    public CommunityModerationService(PostRepository postRepository, CocktailRepository cocktailRepository,
            ReportStore reportStore, Clock clock) {
        this.postRepository = postRepository;
        this.cocktailRepository = cocktailRepository;
        this.reportStore = reportStore;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<ManagedPost> posts(String query, int page, int size) {
        String pattern = query == null || query.isBlank() ? "%" : LikePattern.contains(query);
        Page<Post> found = postRepository.findForAdmin(pattern, PageRequest.of(page, size, LATEST));
        List<Long> ids = found.getContent().stream().map(Post::getId).toList();
        Map<Long, String> catalogSlugs = ids.isEmpty() ? Map.of()
                : cocktailRepository.findAllByRecipePostIdIn(ids).stream()
                        .collect(Collectors.toMap(Cocktail::getRecipePostId, Cocktail::getSlug));
        return PageResponse.from(found,
                post -> ManagedPost.of(PostMapper.summary(post, catalogSlugs.get(post.getId())), post.isHidden()));
    }

    @Transactional
    public void setHidden(Long postId, boolean hidden) {
        postRepository.findNotDeleted(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND))
                .moderate(hidden);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminReport> reports(String state, int page, int size) {
        long total = reportStore.count(state);
        List<AdminReport> items = total == 0 ? List.of() : reportStore.page(state, (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    @Transactional
    public void changeReportState(Long adminId, Long reportId, String state) {
        Long postId = reportStore.changeState(reportId, state, adminId, clock.instant())
                .orElseThrow(() -> new ApiException(ErrorCode.REPORT_NOT_FOUND));
        if ("actioned".equals(state)) {
            postRepository.findById(postId).ifPresent(post -> post.moderate(true));
        }
    }
}
