package com.koktelo.common.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

/** API 오류 응답의 code 값. 프론트는 이 이름으로 오류를 구분한다. */
public enum ErrorCode {
    INVALID_REQUEST(HttpStatus.BAD_REQUEST, "요청 형식이 올바르지 않아요."),
    VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "입력값을 확인해 주세요."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "로그인이 필요한 기능이에요. 로그인한 뒤 다시 시도해 주세요."),
    FORBIDDEN(HttpStatus.FORBIDDEN, "이 계정으로는 할 수 없는 작업이에요. 권한이 있는 계정으로 로그인해 주세요."),
    ORIGIN_NOT_ALLOWED(HttpStatus.FORBIDDEN, "허용되지 않은 출처의 요청이에요."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "찾는 내용이 없거나 삭제됐어요."),
    COCKTAIL_NOT_FOUND(HttpStatus.NOT_FOUND, "칵테일을 찾을 수 없어요."),
    INGREDIENT_NOT_FOUND(HttpStatus.NOT_FOUND, "재료를 찾을 수 없어요."),
    POST_NOT_FOUND(HttpStatus.NOT_FOUND, "게시글을 찾을 수 없어요."),
    NOTIFICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "알림을 찾을 수 없어요."),
    TICKET_NOT_FOUND(HttpStatus.NOT_FOUND, "문의를 찾을 수 없어요."),
    OPINION_GROUP_NOT_FOUND(HttpStatus.NOT_FOUND, "의견 그룹을 찾을 수 없어요."),
    CHAT_NOT_FOUND(HttpStatus.NOT_FOUND, "상담을 찾을 수 없어요."),
    CHAT_BUSY(HttpStatus.CONFLICT, "이전 답변을 만드는 중이에요. 답변이 끝난 뒤 다시 보내 주세요."),
    CHAT_ESCALATED(HttpStatus.CONFLICT, "운영팀에 넘긴 상담이에요. 이어지는 내용은 문의 상세에서 확인해 주세요."),
    CHAT_LIMIT(HttpStatus.CONFLICT, "한 상담에서 나눌 수 있는 대화를 모두 썼어요. 새 상담을 시작해 주세요."),
    CHAT_EMPTY(HttpStatus.BAD_REQUEST, "질문을 한 번 이상 보낸 뒤에 운영팀에 넘길 수 있어요."),
    CHAT_SERVER_BUSY(HttpStatus.SERVICE_UNAVAILABLE, "지금 상담 요청이 많아요. 잠시 뒤 다시 시도해 주세요."),
    REPORT_NOT_FOUND(HttpStatus.NOT_FOUND, "신고를 찾을 수 없어요."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없어요."),
    MODERATION_NOT_ALLOWED(HttpStatus.FORBIDDEN, "이 계정은 변경할 수 없어요."),
    SUSPEND_UNTIL_INVALID(HttpStatus.BAD_REQUEST, "임시 정지는 지금보다 나중인 종료 시각이 필요해요."),
    DATE_RANGE_INVALID(HttpStatus.BAD_REQUEST, "시작일이 종료일보다 늦어요."),
    BOARD_KIND_INVALID(HttpStatus.BAD_REQUEST, "게시판 종류는 레시피(recipe) 또는 일반 글(general)이에요."),
    BOARD_CLOSED(HttpStatus.FORBIDDEN, "현재 이 게시판에는 글을 올릴 수 없어요."),
    BOARD_IMMUTABLE(HttpStatus.BAD_REQUEST, "게시글의 게시판은 바꿀 수 없어요."),
    RECIPE_REQUIRED(HttpStatus.BAD_REQUEST, "레시피 게시판의 글에는 레시피가 필요해요."),
    RECIPE_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "질문 게시판의 글에는 레시피를 넣을 수 없어요."),
    RECIPE_TOO_LONG(HttpStatus.BAD_REQUEST, "조주법이 너무 길어요. 모두 합쳐 4000자 이하로 입력해 주세요."),
    UNKNOWN_CATEGORY(HttpStatus.BAD_REQUEST, "알 수 없는 칵테일 카테고리예요."),
    UNKNOWN_INGREDIENT(HttpStatus.BAD_REQUEST, "알 수 없는 재료가 있어요."),
    CAPTCHA_REQUIRED(HttpStatus.BAD_REQUEST, "보안 확인을 완료해 주세요."),
    CAPTCHA_INVALID(HttpStatus.BAD_REQUEST, "보안 확인에 실패했어요. 다시 시도해 주세요."),
    CAPTCHA_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "보안 확인 서비스에 잠시 문제가 있어요. 잠시 뒤 다시 시도해 주세요."),
    RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS, "요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요."),
    MEDIA_INVALID(HttpStatus.BAD_REQUEST, "사용할 수 없는 이미지예요. 다시 올려 주세요."),
    MEDIA_TYPE_UNSUPPORTED(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "JPEG · PNG · WebP 사진만 올릴 수 있어요."),
    MEDIA_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "사진은 5MB 이하로 올려 주세요."),
    MEDIA_STORAGE_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "사진 저장소에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요."),
    CATALOG_NOT_ELIGIBLE(HttpStatus.BAD_REQUEST, "레시피가 있는 레시피 게시판 글만 도감에 등록할 수 있어요."),
    CATALOG_ALREADY_REGISTERED(HttpStatus.CONFLICT, "이미 도감에 등록된 레시피예요."),
    REPORT_DUPLICATE(HttpStatus.CONFLICT, "이미 신고한 글이에요."),
    REPORT_ALREADY_HANDLED(HttpStatus.CONFLICT, "이미 다른 운영자가 처리한 신고예요. 목록을 새로 불러올게요."),
    BOARD_KEY_TAKEN(HttpStatus.CONFLICT, "이미 쓰고 있는 게시판 주소 키예요. 다른 키를 입력해 주세요."),
    REPORT_OWN_POST(HttpStatus.BAD_REQUEST, "내 글은 신고할 수 없어요."),
    NOT_RECIPE_POST(HttpStatus.BAD_REQUEST, "레시피가 있는 글만 즐겨찾기할 수 있어요."),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "지원하지 않는 요청 방식이에요."),
    UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "지원하지 않는 요청 형식이에요."),
    SESSION_EXPIRED(HttpStatus.UNAUTHORIZED, "로그인한 지 오래되어 자동으로 로그아웃됐어요. 다시 로그인해 주세요."),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED,
            "이메일 또는 비밀번호가 맞지 않아요. 대소문자와 오타를 확인해 주세요. 비밀번호가 기억나지 않으면 '비밀번호 찾기'를 눌러 주세요."),
    ACCOUNT_SUSPENDED(HttpStatus.FORBIDDEN, "운영 정책에 따라 이 계정은 잠시 이용이 정지됐어요."),
    ACCOUNT_BANNED(HttpStatus.FORBIDDEN, "운영 정책에 따라 이 계정은 영구 정지되어 로그인할 수 없어요."),
    EMAIL_TAKEN(HttpStatus.CONFLICT, "이미 가입된 이메일이에요."),
    NICKNAME_TAKEN(HttpStatus.CONFLICT, "이미 사용 중인 닉네임이에요."),
    PASSWORD_TOO_LONG(HttpStatus.BAD_REQUEST, "비밀번호가 너무 길어요. 영문 기준 72자 이하로 입력해 주세요."),
    RESET_TOKEN_INVALID(HttpStatus.BAD_REQUEST, "재설정 링크가 만료됐거나 이미 사용됐어요. 다시 요청해 주세요."),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "서버에 잠시 문제가 생겼어요. 잠시 후 다시 시도해 주세요.");

    private final HttpStatus status;
    private final String message;

    ErrorCode(HttpStatus status, String message) {
        this.status = status;
        this.message = message;
    }

    public HttpStatus status() {
        return status;
    }

    public String message() {
        return message;
    }

    /** Spring이 만든 표준 오류에 붙일 기본 code. */
    public static ErrorCode fromStatus(HttpStatusCode status) {
        return switch (status.value()) {
            case 400 -> INVALID_REQUEST;
            case 401 -> UNAUTHORIZED;
            case 403 -> FORBIDDEN;
            case 404 -> NOT_FOUND;
            case 405 -> METHOD_NOT_ALLOWED;
            case 415 -> UNSUPPORTED_MEDIA_TYPE;
            default -> status.is4xxClientError() ? INVALID_REQUEST : INTERNAL_ERROR;
        };
    }
}
