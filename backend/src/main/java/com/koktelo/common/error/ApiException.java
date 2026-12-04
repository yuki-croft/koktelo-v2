package com.koktelo.common.error;

import java.util.Map;

/**
 * 서비스 계층이 의도해서 던지는 오류. ApiExceptionHandler가 ProblemDetail로 바꾼다.
 * detail · properties를 주면 기본 문구 대신 그 문구를 쓰고, 추가 필드를 응답에 붙인다(예: 정지 종료 시각).
 */
public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;
    private final Map<String, Object> properties;

    public ApiException(ErrorCode errorCode) {
        this(errorCode, errorCode.message(), Map.of());
    }

    public ApiException(ErrorCode errorCode, String detail, Map<String, Object> properties) {
        super(detail);
        this.errorCode = errorCode;
        this.properties = Map.copyOf(properties);
    }

    public ErrorCode errorCode() {
        return errorCode;
    }

    public Map<String, Object> properties() {
        return properties;
    }
}
