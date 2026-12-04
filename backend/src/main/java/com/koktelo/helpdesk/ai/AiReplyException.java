package com.koktelo.helpdesk.ai;

/** 자동 답변 실패. retryable=false(키 없음 등)면 남은 시도와 관계없이 바로 failed로 바꾼다. 메시지는 로그에 그대로 남으므로 영어 코드(예: exaone_http_401)로 쓰고 비밀 값을 넣지 않는다. */
public class AiReplyException extends RuntimeException {

    private final boolean retryable;

    public AiReplyException(String message, boolean retryable) {
        super(message);
        this.retryable = retryable;
    }

    public boolean retryable() {
        return retryable;
    }
}
