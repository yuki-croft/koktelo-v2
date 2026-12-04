package com.koktelo.community.abv;

/** 도수를 비워 둔 레시피가 저장됐다. 커밋 뒤 AbvEstimator가 받는다. */
public record AbvEstimateRequested(Long postId) {
}
