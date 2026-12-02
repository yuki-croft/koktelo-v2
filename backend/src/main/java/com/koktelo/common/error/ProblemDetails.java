package com.koktelo.common.error;

import java.util.List;
import org.springframework.http.ProblemDetail;

/** 계약의 오류 형식 { status, title, detail, code, errors }을 만드는 한 곳. */
public final class ProblemDetails {

    public static final String CODE = "code";
    public static final String ERRORS = "errors";

    private ProblemDetails() {
    }

    public static ProblemDetail of(ErrorCode code) {
        return of(code, code.message());
    }

    public static ProblemDetail of(ErrorCode code, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(code.status(), detail);
        problem.setTitle(code.status().getReasonPhrase());
        problem.setProperty(CODE, code.name());
        return problem;
    }

    public static ProblemDetail validation(List<FieldViolation> violations) {
        ProblemDetail problem = of(ErrorCode.VALIDATION_FAILED);
        problem.setProperty(ERRORS, violations);
        return problem;
    }

    /** errors 배열의 한 항목. */
    public record FieldViolation(String field, String message) {
    }
}
