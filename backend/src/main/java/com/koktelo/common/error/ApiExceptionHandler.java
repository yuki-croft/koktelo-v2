package com.koktelo.common.error;

import com.koktelo.common.error.ProblemDetails.FieldViolation;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.Nullable;
import org.springframework.security.authentication.AccountStatusException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * MVC 단계의 모든 오류를 계약의 ProblemDetail(JSON)로 바꾼다.
 * Spring 표준 예외(잘못된 JSON, 없는 경로, 형식 오류 등)는 부모 클래스가 처리하고, 여기서 code를 붙인다.
 * 보안 필터 단계의 401·403은 common.security의 처리기가 같은 형식으로 쓴다.
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ProblemDetail> handleApiException(ApiException exception) {
        ErrorCode code = exception.errorCode();
        log.info("event=api.error code={} status={}", code.name(), code.status().value());
        ProblemDetail problem = ProblemDetails.of(code, exception.getMessage());
        exception.properties().forEach(problem::setProperty);
        return ResponseEntity.status(code.status()).body(problem);
    }

    /** 로그인 실패. 없는 이메일과 틀린 비밀번호를 구분하지 않는다(가입 여부 노출 방지). */
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ProblemDetail> handleBadCredentials(BadCredentialsException exception) {
        return handleApiException(new ApiException(ErrorCode.INVALID_CREDENTIALS));
    }

    /** 정지 · 영구 정지 계정. 로그인은 LoginService가 비밀번호를 확인한 뒤 자세한 안내로 바꾼다. */
    @ExceptionHandler(AccountStatusException.class)
    public ResponseEntity<ProblemDetail> handleAccountStatus(AccountStatusException exception) {
        return handleApiException(new ApiException(ErrorCode.ACCOUNT_SUSPENDED));
    }

    /** 예상하지 못한 오류. 내부 정보는 로그에만 남기고 응답에는 일반 문구만 보낸다. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception exception) {
        log.error("event=api.unexpected_error type={}", exception.getClass().getName(), exception);
        ErrorCode code = ErrorCode.INTERNAL_ERROR;
        return ResponseEntity.status(code.status()).body(ProblemDetails.of(code));
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        List<FieldViolation> violations = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> new FieldViolation(error.getField(), fieldMessage(error.getDefaultMessage())))
                .toList();
        return ResponseEntity.badRequest().headers(headers).body(ProblemDetails.validation(violations));
    }

    /** 멀티파트 한도(5MB) 초과는 서비스에 닿기 전에 막힌다. 사진 업로드 계약의 413 코드로 맞춘다. */
    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(
            MaxUploadSizeExceededException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        ErrorCode code = ErrorCode.MEDIA_TOO_LARGE;
        log.info("event=api.error code={} status={}", code.name(), code.status().value());
        return ResponseEntity.status(code.status()).body(ProblemDetails.of(code));
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception exception,
            @Nullable Object body,
            HttpHeaders headers,
            HttpStatusCode statusCode,
            WebRequest request) {
        ErrorCode code = ErrorCode.fromStatus(statusCode);
        ProblemDetail problem = body instanceof ProblemDetail detail ? detail : ProblemDetail.forStatus(statusCode);
        problem.setDetail(code.message());
        if (problem.getProperties() == null || !problem.getProperties().containsKey(ProblemDetails.CODE)) {
            problem.setProperty(ProblemDetails.CODE, code.name());
        }
        log.info("event=api.error code={} status={} type={}",
                code.name(), statusCode.value(), exception.getClass().getSimpleName());
        return ResponseEntity.status(statusCode).headers(headers).body(problem);
    }

    /** 형식 변환 실패(예: page=abc)는 기술 문구 대신 안내 문구로 바꾼다. */
    private static String fieldMessage(@Nullable String message) {
        if (message == null || message.startsWith("Failed to convert")) {
            return "값의 형식이 올바르지 않아요.";
        }
        return message;
    }
}
