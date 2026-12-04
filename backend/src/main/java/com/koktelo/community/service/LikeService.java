package com.koktelo.community.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReactionStore;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 좋아요 설정 · 해제(멱등). 공개 글만 대상이다. 개수는 ReactionStore가 원자적으로 맞춘다. */
@Service
@Transactional
public class LikeService {

    private final PostRepository postRepository;
    private final ReactionStore reactions;

    public LikeService(PostRepository postRepository, ReactionStore reactions) {
        this.postRepository = postRepository;
        this.reactions = reactions;
    }

    public void like(Long userId, Long postId) {
        requireVisible(postId);
        reactions.like(postId, userId);
    }

    public void unlike(Long userId, Long postId) {
        requireVisible(postId);
        reactions.unlike(postId, userId);
    }

    private void requireVisible(Long postId) {
        if (postRepository.findVisible(postId).isEmpty()) {
            throw new ApiException(ErrorCode.POST_NOT_FOUND);
        }
    }
}
