package com.koktelo.community.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.censor.ProfanityFilter;
import com.koktelo.community.domain.Comment;
import com.koktelo.community.domain.Post;
import com.koktelo.community.dto.CommentDtos.CommentResponse;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.community.repository.CommentRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReactionStore;
import com.koktelo.notification.repository.NotificationStore;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 댓글 목록(최신순) · 작성. 작성하면 댓글 수를 원자적으로 늘리고, 다른 사람 글이면 글쓴이에게 알림을 남긴다.
 * 모두 한 트랜잭션이다(1-Pager 006 §2-B).
 */
@Service
@Transactional
public class CommentService {

    static final int NOTIFICATION_EXCERPT = 60;
    private static final Sort LATEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final ReactionStore reactions;
    private final NotificationStore notifications;
    private final AuthorLookup authors;
    private final ProfanityFilter profanity;

    public CommentService(PostRepository postRepository, CommentRepository commentRepository,
            ReactionStore reactions, NotificationStore notifications, AuthorLookup authors, ProfanityFilter profanity) {
        this.profanity = profanity;
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.reactions = reactions;
        this.notifications = notifications;
        this.authors = authors;
    }

    @Transactional(readOnly = true)
    public PageResponse<CommentResponse> list(Long postId, Long viewerId, int page, int size) {
        visiblePost(postId);
        return PageResponse.from(commentRepository.findVisibleByPost(postId, PageRequest.of(page, size, LATEST)),
                comment -> response(comment, viewerId));
    }

    public Long create(Long userId, Long postId, String rawBody) {
        Post post = visiblePost(postId);
        String body = profanity.mask(rawBody); // 1차 욕설 필터(1-Pager 022)
        Comment comment = commentRepository.save(Comment.write(postId, authors.reference(userId), body, authors.now()));
        reactions.incrementComments(postId);
        if (!post.isWrittenBy(userId)) {
            String nickname = authors.nickname(userId);
            notifications.add(post.getAuthor().getId(), "comment", "새 댓글", description(nickname, body),
                    "/community/posts/" + postId);
        }
        return comment.getId();
    }

    /** "<닉네임>님: <댓글 앞 60자>"(코드 포인트 기준). */
    static String description(String nickname, String body) {
        String flat = body.replaceAll("\\s+", " ").strip();
        if (flat.codePointCount(0, flat.length()) > NOTIFICATION_EXCERPT) {
            flat = flat.substring(0, flat.offsetByCodePoints(0, NOTIFICATION_EXCERPT)) + "…";
        }
        return nickname + "님: " + flat;
    }

    private Post visiblePost(Long postId) {
        return postRepository.findVisible(postId).orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND));
    }

    private static CommentResponse response(Comment comment, Long viewerId) {
        return new CommentResponse(
                String.valueOf(comment.getId()),
                new Author(String.valueOf(comment.getAuthor().getId()), comment.getAuthor().getNickname()),
                comment.getBody(),
                comment.getCreatedAt().toString(),
                comment.isWrittenBy(viewerId));
    }
}
