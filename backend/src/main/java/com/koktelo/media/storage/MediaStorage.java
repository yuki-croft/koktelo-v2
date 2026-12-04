package com.koktelo.media.storage;

/** 이미지 파일 저장소(1-Pager 015). 구현을 바꿔도(드라이브 · 다른 저장소) 나머지 코드는 그대로다. */
public interface MediaStorage {

    /** 설정이 갖춰져 쓸 수 있는가. */
    boolean available();

    /** 저장하고 저장소 키(드라이브 파일 ID 등)를 돌려준다. */
    String put(String fileName, String contentType, byte[] bytes);

    /** 저장소 키로 읽는다. 없으면 {@link MediaStorageException}(missing=true). */
    byte[] get(String storageKey);

    /** 지운다. 이미 없으면 조용히 끝낸다. */
    void delete(String storageKey);
}
