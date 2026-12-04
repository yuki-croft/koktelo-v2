package com.koktelo.media.storage;

/** 저장소 실패. 메시지는 로그에 그대로 남으므로 영어 코드로 쓰고 토큰 등 비밀 값을 넣지 않는다. */
public class MediaStorageException extends RuntimeException {

    private final boolean missing;

    public MediaStorageException(String code, boolean missing) {
        super(code);
        this.missing = missing;
    }

    public boolean missing() {
        return missing;
    }
}
