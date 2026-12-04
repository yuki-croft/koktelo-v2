package com.koktelo.community.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.PageQuery;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommentDtos.CommentInput;
import com.koktelo.community.dto.CommentDtos.CommentResponse;
import com.koktelo.community.dto.CommunityResponses.IdResponse;
import com.koktelo.community.service.CommentService;
import com.koktelo.community.service.LikeService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 COMMUNITY_AND_PUBLISHING 2단계: 댓글(목록 공개 · 작성 JWT) · 좋아요(JWT, 멱등 204). 1-Pager 006. */
@RestController
@RequestMapping("/api/v1/posts/{postId}")
public class ReactionController {

    private final CommentService commentService;
    private final LikeService likeService;

    public ReactionController(CommentService commentService, LikeService likeService) {
        this.commentService = commentService;
        this.likeService = likeService;
    }

    @GetMapping("/comments")
    public PageResponse<CommentResponse> comments(@PathVariable Long postId, @Valid @ModelAttribute PageQuery query,
            @AuthenticationPrincipal AuthenticatedUser viewer) {
        return commentService.list(postId, viewer == null ? null : viewer.getId(), query.pageOrDefault(),
                query.sizeOrDefault());
    }

    @PostMapping("/comments")
    public ResponseEntity<IdResponse> comment(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long postId, @Valid @RequestBody CommentInput input) {
        Long id = commentService.create(user.getId(), postId, input.body());
        return ResponseEntity.created(URI.create("/api/v1/posts/" + postId + "/comments"))
                .body(new IdResponse(String.valueOf(id)));
    }

    @PutMapping("/like")
    public ResponseEntity<Void> like(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long postId) {
        likeService.like(user.getId(), postId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/like")
    public ResponseEntity<Void> unlike(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long postId) {
        likeService.unlike(user.getId(), postId);
        return ResponseEntity.noContent().build();
    }
}
