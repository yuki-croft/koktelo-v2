package com.koktelo.catalog.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class InstructionSplitterTest {

    @Test
    void splitsKoreanSentencesAndLineBreaks() {
        String text = "민트 잎을 으깹니다. 얼음을 채웁니다!\n럼을 붓고 저어 줍니다.";
        assertThat(InstructionSplitter.split(text))
                .containsExactly("민트 잎을 으깹니다.", "얼음을 채웁니다!", "럼을 붓고 저어 줍니다.");
    }

    @Test
    void keepsDecimalNumbersInsideStep() {
        assertThat(InstructionSplitter.split("진 1.5온스를 넣습니다. 잘 젓습니다."))
                .containsExactly("진 1.5온스를 넣습니다.", "잘 젓습니다.");
    }

    @Test
    void emptyInputGivesEmptyList() {
        assertThat(InstructionSplitter.split(null)).isEmpty();
        assertThat(InstructionSplitter.split("   ")).isEmpty();
    }
}
