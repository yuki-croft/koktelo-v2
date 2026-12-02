package com.koktelo.common.error;

/** 서비스 계층이 의도해서 던지는 오류. ApiExceptionHandler가 ProblemDetail로 바꾼다. */
public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;

    public ApiException(ErrorCode errorCode) {
        super(errorCode.message());
        this.errorCode = errorCode;
    }

    public ErrorCode errorCode() {
        return errorCode;
    }
}
