package com.koktelo.community.censor;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.jobs.DailyHousekeeping;
import com.koktelo.community.opinion.PostOpinionClassifier;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/**
 * Vercel Cron이 부르는 2차 점검 실행 API(1-Pager 022 §3). 컨테이너가 쉬는 동안 앱 안 스케줄이 돌지 않으므로
 * vercel.json crons가 하루 2번 부른다. 욕설 점검 뒤 게시판 여론 분류(1-Pager 023)도 몇 묶음 돌린다. Vercel이 보내는 "Authorization: Bearer $CRON_SECRET"만 받는다.
 * 비밀값이 설정되지 않았으면 이 경로는 없는 것처럼 404다.
 */
@RestController
public class BoardReviewJobController {

    /** 한 번 호출에 여론 분류를 돌릴 최대 묶음 수(20개씩, 1-Pager 023) */
    static final int OPINION_BATCHES = 3;

    private final CensorWorker worker;
    private final PostOpinionClassifier opinions;
    private final DailyHousekeeping housekeeping;
    private final Clock clock;
    private final byte[] expected;

    public BoardReviewJobController(CensorWorker worker, PostOpinionClassifier opinions,
            DailyHousekeeping housekeeping, Clock clock,
            @Value("${koktelo.jobs.cron-secret:}") String secret) {
        this.worker = worker;
        this.opinions = opinions;
        this.housekeeping = housekeeping;
        this.clock = clock;
        this.expected = secret.isBlank() ? null : ("Bearer " + secret).getBytes(StandardCharsets.UTF_8);
    }

    @GetMapping("/api/v1/internal/jobs/board-review")
    public JobResult run(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        if (expected == null) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        byte[] given = auth == null ? new byte[0] : auth.getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expected, given)) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        DailyHousekeeping.Summary cleanup = housekeeping.run();
        CensorWorker.Summary review = worker.run();
        return new JobResult(review, opinions.classifyBatches(OPINION_BATCHES, clock), cleanup);
    }

    /** 욕설 점검, 여론 분류, 일일 정리 결과. */
    public record JobResult(CensorWorker.Summary review, int opinionsClassified, DailyHousekeeping.Summary housekeeping) {
    }
}
