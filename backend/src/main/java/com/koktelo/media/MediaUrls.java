package com.koktelo.media;

/** 사진 주소(같은 출처): /api/v1/media/{mediaId}. 글 · 즐겨찾기 · 도감이 같은 규칙을 쓴다. */
public final class MediaUrls {

    public static final String PREFIX = "/api/v1/media/";

    private MediaUrls() {
    }

    public static String of(Long mediaId) {
        return mediaId == null ? null : PREFIX + mediaId;
    }
}
