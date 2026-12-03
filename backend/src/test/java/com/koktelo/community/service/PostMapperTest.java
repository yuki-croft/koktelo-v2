package com.koktelo.community.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PostMapperTest {

    @Test
    void excerptFlattensWhitespace() {
        assertThat(PostMapper.excerpt("  첫 줄\n\n둘째\t줄  ")).isEqualTo("첫 줄 둘째 줄");
    }

    @Test
    void excerptCutsAt140CodePointsWithoutSplittingEmoji() {
        String body = "가".repeat(139) + "🍸" + "끝";

        String excerpt = PostMapper.excerpt(body);

        assertThat(excerpt.codePointCount(0, excerpt.length())).isEqualTo(140);
        assertThat(excerpt).endsWith("🍸");
    }
}
