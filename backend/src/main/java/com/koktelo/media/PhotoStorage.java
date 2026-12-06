package com.koktelo.media;

import java.io.InputStream;
import java.util.Optional;

/** 사진 원본 저장소(MongoDB GridFS). 서비스는 이 인터페이스만 보고, 테스트에서는 가짜로 바꾼다. */
public interface PhotoStorage {

    /** 저장하고 키(GridFS ObjectId 16진 문자열)를 돌려준다. */
    String store(byte[] bytes, String contentType, Long uploaderId);

    /** 키의 파일을 연다. 없으면 비어 있다. */
    Optional<StoredPhoto> open(String key);

    /** 키의 파일을 지운다. 없어도 오류가 아니다. */
    void delete(String key);

    /** 열린 사진: 내용 스트림과 길이(바이트). */
    record StoredPhoto(InputStream content, long length) {
    }
}
