package com.koktelo.media;

/** 업로드 이미지의 공개 경로(같은 출처, 계약 media 규칙). 이미지가 없으면 null. */
public final class MediaPaths {

    public static final String PREFIX = "/api/v1/media/";

    private MediaPaths() {
    }

    public static String of(Long mediaId) {
        return mediaId == null ? null : PREFIX + mediaId;
    }
}
