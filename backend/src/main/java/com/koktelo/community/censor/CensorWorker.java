package com.koktelo.community.censor;

import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ExaoneClient;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 2차 욕설 점검(1-Pager 022 §3): 하루 2번(03:00 · 15:00 KST) 바뀐 글 · 댓글을 EXAONE에 보내 욕설을 *로 가린다.
 * 규칙 필터를 먼저 다시 거친 뒤 AI가 찾은 표현을 가린다. 한 회차는 시간 예산 · 최대 글 수 안에서 끝내고 남은 글은 다음 회차에.
 * 로그에는 글 ID · 개수 · 소요 시간만 남긴다(글 내용은 남기지 않음).
 */
@Component
public class CensorWorker {

    static final Duration RUN_STALE = Duration.ofHours(3);
    static final int PAGE = 10;
    private static final Logger log = LoggerFactory.getLogger(CensorWorker.class);

    private final CensorStore store;
    private final ExaoneClient client;
    private final ProfanityFilter filter;
    private final Clock clock;
    private final ReviewLimits limits;

    public CensorWorker(CensorStore store, ExaoneClient client, ProfanityFilter filter, Clock clock,
            ReviewLimits limits) {
        this.store = store;
        this.client = client;
        this.filter = filter;
        this.clock = clock;
        this.limits = limits;
    }

    @Scheduled(cron = "${koktelo.board-review.cron:0 0 3,15 * * *}", zone = "Asia/Seoul")
    public void scheduled() {
        if (limits.enabled()) {
            run();
        }
    }

    /** 한 회차를 돈다. 다른 서버가 이미 돌고 있으면 아무것도 하지 않는다. */
    public Summary run() {
        Instant started = clock.instant();
        if (!store.claimRun(started, RUN_STALE)) {
            log.info("event=board_review.skipped reason=running");
            return Summary.SKIPPED;
        }
        Summary summary = Summary.EMPTY;
        try {
            summary = reviewUntilLimit(started.plus(limits.timeBudget()));
        } finally {
            store.finishRun(clock.instant());
        }
        log.info("event=board_review.done reviewed={} masked={} failed={} elapsedMs={}", summary.reviewed(),
                summary.masked(), summary.failed(), Duration.between(started, clock.instant()).toMillis());
        return summary;
    }

    /** 시간 · 글 수 한도 안에서 점검한다. 이번 회차에 이미 본 글이 다시 나오면(실패 · 경합) 멈춘다. */
    private Summary reviewUntilLimit(Instant deadline) {
        Summary summary = Summary.EMPTY;
        Set<Long> seen = new HashSet<>();
        while (seen.size() < limits.maxPosts() && clock.instant().isBefore(deadline)) {
            List<Long> page = store.postsToReview(Math.min(PAGE, limits.maxPosts() - seen.size()));
            List<Long> fresh = page.stream().filter(seen::add).toList();
            if (fresh.isEmpty()) {
                break;
            }
            for (Long postId : fresh) {
                summary = summary.plus(review(postId));
            }
        }
        return summary;
    }

    Outcome review(Long postId) {
        try {
            return store.snapshot(postId).map(this::apply).orElse(Outcome.CLEAN);
        } catch (RuntimeException exception) {
            store.markTried(postId, clock.instant());
            log.warn("event=board_review.failed postId={} reason={}", postId, exception.getClass().getSimpleName());
            return Outcome.FAILED;
        }
    }

    private Outcome apply(CensorStore.Snapshot snapshot) {
        List<String> words = CensorPrompt.parse(client.chat(CensorPrompt.messages(snapshot)))
                .orElseThrow(() -> new AiReplyException("censor_unparsable", true));
        // 공식 칵테일 · 재료 이름 안의 말은 AI가 골라도 가리지 않는다(오리지널 제외)
        ProfanityMasker ai = new ProfanityMasker(words.stream().filter(word -> !filter.protects(word)).toList());
        Instant now = clock.instant();
        CensorStore.Texts masked = snapshot.texts().map(text -> ai.mask(filter.mask(text)));
        boolean found = !masked.equals(snapshot.texts());
        if (!store.applyPost(snapshot, masked, now)) {
            store.markTried(snapshot.postId(), now); // 점검 중에 고쳐진 글: 다음 회차에 다시 본다
            return Outcome.CLEAN;
        }
        for (CensorStore.CommentText comment : snapshot.comments()) {
            String body = ai.mask(filter.mask(comment.body()));
            found |= !body.equals(comment.body());
            store.applyComment(comment, body, now);
        }
        return found ? Outcome.MASKED : Outcome.CLEAN;
    }

    /** 글 하나의 결과. */
    enum Outcome { CLEAN, MASKED, FAILED }

    /** 회차 요약(관리 API 응답 · 로그). */
    public record Summary(boolean ran, int reviewed, int masked, int failed) {

        static final Summary SKIPPED = new Summary(false, 0, 0, 0);
        static final Summary EMPTY = new Summary(true, 0, 0, 0);

        Summary plus(Outcome outcome) {
            return switch (outcome) {
                case CLEAN -> new Summary(true, reviewed + 1, masked, failed);
                case MASKED -> new Summary(true, reviewed + 1, masked + 1, failed);
                case FAILED -> new Summary(true, reviewed, masked, failed + 1);
            };
        }
    }
}
