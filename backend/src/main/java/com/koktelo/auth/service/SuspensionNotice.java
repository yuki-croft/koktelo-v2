package com.koktelo.auth.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserStatus;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;

/**
 * 정지된 계정의 로그인 안내(1-Pager 017). 임시 정지는 언제까지인지와 남은 날(올림)을 함께 알려 준다.
 * 응답 필드: suspendedUntil(ISO-8601), remainingDays(1 이상). 시각은 한국 시간으로 보여 준다.
 */
public final class SuspensionNotice {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");
    private static final DateTimeFormatter UNTIL =
            DateTimeFormatter.ofPattern("yyyy년 M월 d일 a h시 mm분", Locale.KOREAN).withZone(KST);

    private SuspensionNotice() {
    }

    public static ApiException of(User user, Instant now) {
        if (user.getStatus() == UserStatus.BANNED || user.getSuspendedUntil() == null) {
            return new ApiException(ErrorCode.ACCOUNT_BANNED);
        }
        Instant until = user.getSuspendedUntil();
        int days = remainingDays(now, until);
        String detail = "운영 정책에 따라 이 계정은 " + UNTIL.format(until) + "까지 이용이 정지됐어요. "
                + days + "일 남았어요. 정지가 끝나면 다시 로그인할 수 있어요.";
        return new ApiException(ErrorCode.ACCOUNT_SUSPENDED, detail,
                Map.of("suspendedUntil", until.toString(), "remainingDays", days));
    }

    /** 남은 시간을 날로 올림한다. 1시간이 남아도 1일로 보여 준다. */
    static int remainingDays(Instant now, Instant until) {
        long seconds = Math.max(0, Duration.between(now, until).toSeconds());
        return (int) Math.max(1, (seconds + 86_399) / 86_400);
    }
}
