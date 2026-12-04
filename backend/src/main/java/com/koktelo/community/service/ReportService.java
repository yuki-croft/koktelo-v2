package com.koktelo.community.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Post;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReportStore;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 게시글 신고 접수(1-Pager 008). 공개 글만, 자기 글 제외, 같은 글은 한 번만. 처리는 관리자가 한다. */
@Service
public class ReportService {

    private final PostRepository postRepository;
    private final ReportStore store;

    public ReportService(PostRepository postRepository, ReportStore store) {
        this.postRepository = postRepository;
        this.store = store;
    }

    @Transactional
    public Long report(Long reporterId, Long postId, String reason) {
        Post post = postRepository.findVisible(postId).orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND));
        if (post.isWrittenBy(reporterId)) {
            throw new ApiException(ErrorCode.REPORT_OWN_POST);
        }
        return store.add(postId, reporterId, reason)
                .orElseThrow(() -> new ApiException(ErrorCode.REPORT_DUPLICATE));
    }
}
