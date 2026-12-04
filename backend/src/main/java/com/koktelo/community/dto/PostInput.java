package com.koktelo.community.dto;

import com.koktelo.community.domain.Board;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

/**
 * 계약 PostInput { board, title, body, imageMediaId, recipe }. 길이 제한은 프론트 입력 제한 · DB 제약과 같다.
 * 게시판별 recipe 필수 · 금지와 조주법 합친 길이는 서비스에서 검사한다(필드 하나로 판단할 수 없음).
 */
public record PostInput(
        @NotNull(message = "게시판을 선택해 주세요.")
        @Pattern(regexp = Board.KEY_PATTERN, message = "알 수 없는 게시판이에요.")
        String board,
        @NotBlank(message = "제목을 입력해 주세요.")
        @Size(max = 120, message = "제목은 120자 이하로 입력해 주세요.")
        String title,
        @NotBlank(message = "본문을 입력해 주세요.")
        @Size(max = 8000, message = "본문은 8000자 이하로 입력해 주세요.")
        String body,
        @Pattern(regexp = "\\d{1,18}", message = "이미지 값이 올바르지 않아요.")
        String imageMediaId,
        @Valid
        RecipeInput recipe) {

    public PostInput {
        title = title == null ? null : title.strip();
    }

    public Long imageMediaIdValue() {
        return imageMediaId == null ? null : Long.valueOf(imageMediaId);
    }

    /** 계약 RecipeInput */
    public record RecipeInput(
            @NotBlank(message = "칵테일 이름을 입력해 주세요.")
            @Size(max = 80, message = "칵테일 이름은 80자 이하로 입력해 주세요.")
            String name,
            @NotBlank(message = "카테고리를 선택해 주세요.")
            @Size(max = 80, message = "카테고리 값이 너무 길어요.")
            String categorySlug,
            @DecimalMin(value = "0", message = "도수는 0 이상이어야 해요.")
            @DecimalMax(value = "100", message = "도수는 100 이하여야 해요.")
            @Digits(integer = 3, fraction = 2, message = "도수는 소수점 둘째 자리까지 입력해 주세요.")
            BigDecimal abv,
            @NotEmpty(message = "재료를 하나 이상 입력해 주세요.")
            @Size(max = 30, message = "재료는 30개까지 입력할 수 있어요.")
            List<@Valid @NotNull RecipeLineInput> ingredients,
            @NotEmpty(message = "조주법을 입력해 주세요.")
            @Size(max = 30, message = "조주법은 30단계까지 입력할 수 있어요.")
            List<@NotBlank(message = "빈 단계가 있어요.") @Size(max = 500, message = "한 단계는 500자 이하로 입력해 주세요.")
                    String> instructions) {

        public RecipeInput {
            name = name == null ? null : name.strip();
        }
    }

    /** 계약 RecipeInput.ingredients의 한 줄 */
    public record RecipeLineInput(
            @NotBlank(message = "재료를 선택해 주세요.")
            @Size(max = 180, message = "재료 값이 너무 길어요.")
            String ingredientSlug,
            @NotNull(message = "분량을 입력해 주세요.")
            @DecimalMin(value = "0", inclusive = false, message = "분량은 0보다 커야 해요.")
            @Digits(integer = 6, fraction = 2, message = "분량은 소수점 둘째 자리까지 입력해 주세요.")
            BigDecimal amount,
            @NotBlank(message = "단위를 입력해 주세요.")
            @Size(max = 12, message = "단위는 12자 이하로 입력해 주세요.")
            String unit) {

        public RecipeLineInput {
            unit = unit == null ? null : unit.strip();
        }
    }
}
