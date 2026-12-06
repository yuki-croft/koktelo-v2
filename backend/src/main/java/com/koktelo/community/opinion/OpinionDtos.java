package com.koktelo.community.opinion;

import java.util.List;

/** 여론 통계 응답(1-Pager 023). ID는 문자열(계약 공통 규칙). */
public final class OpinionDtos {

    private OpinionDtos() {
    }

    /** 분위기별 글 수. */
    public record SentimentCount(long positive, long neutral, long negative) {
    }

    /** 화제 하나: 글 수와 분위기 나눔. */
    public record TopicStat(String id, String title, String summary, long postCount, long positive, long neutral,
            long negative) {
    }

    public record BoardOpinions(long totalPosts, long unclassifiedCount, SentimentCount sentiment,
            List<TopicStat> topics) {
    }

    /** 화제의 근거 글. sentiment는 아직 매기지 않았으면 null. */
    public record TopicPost(String id, String board, String title, String authorNickname, String sentiment,
            String createdAt) {
    }
}
