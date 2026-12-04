package com.koktelo.community.censor;

/** 레시피 글을 저장했다 — 커밋 뒤 욕설 검사를 맡긴다(1-Pager 018). */
public record CensorRequested(Long postId) {
}
