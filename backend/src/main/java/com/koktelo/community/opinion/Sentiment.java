package com.koktelo.community.opinion;

import java.util.Locale;
import java.util.Optional;

/** 글 분위기(V17 ck_posts_sentiment). AI가 다른 값을 주면 버린다. */
public enum Sentiment {
    POSITIVE,
    NEUTRAL,
    NEGATIVE;

    public String value() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static Optional<Sentiment> parse(String text) {
        if (text == null) {
            return Optional.empty();
        }
        for (Sentiment sentiment : values()) {
            if (sentiment.value().equals(text.strip().toLowerCase(Locale.ROOT))) {
                return Optional.of(sentiment);
            }
        }
        return Optional.empty();
    }
}
