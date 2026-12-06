package com.koktelo.community.censor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.opinion.PostOpinionClassifier;
import java.time.Clock;
import org.junit.jupiter.api.Test;

/** Vercel Cron 호출: 비밀값이 없으면 404, 틀리면 401, 맞으면 한 회차를 돈다. */
class BoardReviewJobControllerTest {

    private final CensorWorker worker = mock(CensorWorker.class);
    private final PostOpinionClassifier opinions = mock(PostOpinionClassifier.class);
    private final Clock clock = Clock.systemUTC();

    private BoardReviewJobController controller(String secret) {
        return new BoardReviewJobController(worker, opinions, clock, secret);
    }

    private static ErrorCode code(Throwable thrown) {
        return ((ApiException) thrown).errorCode();
    }

    @Test
    void hiddenWithoutConfiguredSecret() {
        BoardReviewJobController controller = controller("");
        assertThatThrownBy(() -> controller.run("Bearer anything"))
                .satisfies(thrown -> assertThat(code(thrown)).isEqualTo(ErrorCode.NOT_FOUND));
        verifyNoInteractions(worker, opinions);
    }

    @Test
    void rejectsWrongOrMissingSecret() {
        BoardReviewJobController controller = controller("s3cret-value");
        assertThatThrownBy(() -> controller.run("Bearer wrong"))
                .satisfies(thrown -> assertThat(code(thrown)).isEqualTo(ErrorCode.UNAUTHORIZED));
        assertThatThrownBy(() -> controller.run(null))
                .satisfies(thrown -> assertThat(code(thrown)).isEqualTo(ErrorCode.UNAUTHORIZED));
        verifyNoInteractions(worker);
    }

    @Test
    void runsReviewThenOpinionsWithCorrectSecret() {
        CensorWorker.Summary summary = new CensorWorker.Summary(true, 3, 1, 0);
        when(worker.run()).thenReturn(summary);
        when(opinions.classifyBatches(BoardReviewJobController.OPINION_BATCHES, clock)).thenReturn(20);

        assertThat(controller("s3cret-value").run("Bearer s3cret-value"))
                .isEqualTo(new BoardReviewJobController.JobResult(summary, 20));
    }
}
