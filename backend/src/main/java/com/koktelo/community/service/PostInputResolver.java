package com.koktelo.community.service;

import com.koktelo.catalog.domain.CocktailCategory;
import com.koktelo.catalog.domain.Ingredient;
import com.koktelo.catalog.repository.CocktailCategoryRepository;
import com.koktelo.catalog.repository.IngredientRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.censor.ProfanityFilter;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.Post.PostContent;
import com.koktelo.community.domain.PostRecipe.RecipeContent;
import com.koktelo.community.domain.RecipeLine;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.dto.PostInput.RecipeInput;
import com.koktelo.community.dto.PostInput.RecipeLineInput;
import com.koktelo.community.repository.BoardRepository;
import com.koktelo.community.repository.PostViewerQuery;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * PostInput → 저장할 값. 필드 하나로 판단할 수 없는 규칙을 여기서 검사한다(1-Pager 005 §2-C):
 * 게시판별 레시피 필수 · 금지, 분류 · 재료 slug 존재, 조주법 합친 길이, 본인 이미지. 글자는 1차 욕설 필터를 거친다.
 */
@Component
public class PostInputResolver {

    static final int MAX_INSTRUCTIONS_CHARS = 4000;

    private final BoardRepository boardRepository;
    private final CocktailCategoryRepository categoryRepository;
    private final IngredientRepository ingredientRepository;
    private final PostViewerQuery viewerQuery;
    private final ProfanityFilter profanity;

    public PostInputResolver(BoardRepository boardRepository, CocktailCategoryRepository categoryRepository,
            IngredientRepository ingredientRepository, PostViewerQuery viewerQuery, ProfanityFilter profanity) {
        this.profanity = profanity;
        this.boardRepository = boardRepository;
        this.categoryRepository = categoryRepository;
        this.ingredientRepository = ingredientRepository;
        this.viewerQuery = viewerQuery;
    }

    public Board board(String key) {
        return boardRepository.findByKey(key)
                .orElseThrow(() -> new ApiException(ErrorCode.BOARD_CLOSED));
    }

    public PostContent content(PostInput input, Long authorId) {
        Long mediaId = input.imageMediaIdValue();
        if (mediaId != null && !viewerQuery.mediaOwnedBy(mediaId, authorId)) {
            throw new ApiException(ErrorCode.MEDIA_INVALID);
        }
        // 1차 욕설 필터(1-Pager 022): 저장 전에 같은 길이의 *로 가린다
        return new PostContent(profanity.mask(input.title()), profanity.mask(input.body()), mediaId);
    }

    /** 레시피 게시판이면 레시피를 해석해 돌려주고, 일반 게시판이면 null(레시피가 오면 거부). */
    public RecipeContent recipe(Board board, RecipeInput input) {
        if (!board.isRecipe()) {
            if (input != null) {
                throw new ApiException(ErrorCode.RECIPE_NOT_ALLOWED);
            }
            return null;
        }
        if (input == null) {
            throw new ApiException(ErrorCode.RECIPE_REQUIRED);
        }
        List<String> steps = profanity.maskAll(steps(input.instructions()));
        CocktailCategory category = categoryRepository.findBySlug(input.categorySlug())
                .orElseThrow(() -> new ApiException(ErrorCode.UNKNOWN_CATEGORY));
        return new RecipeContent(profanity.mask(input.name()), category, input.abv(), lines(input.ingredients()), steps);
    }

    private List<RecipeLine> lines(List<RecipeLineInput> inputs) {
        List<String> slugs = inputs.stream().map(RecipeLineInput::ingredientSlug).distinct().toList();
        Map<String, Ingredient> bySlug = ingredientRepository.findAllBySlugIn(slugs).stream()
                .collect(Collectors.toMap(Ingredient::getSlug, Function.identity()));
        if (bySlug.size() != slugs.size()) {
            throw new ApiException(ErrorCode.UNKNOWN_INGREDIENT);
        }
        return inputs.stream()
                .map(line -> new RecipeLine(bySlug.get(line.ingredientSlug()), line.amount(), line.unit()))
                .toList();
    }

    /** 단계 안의 줄바꿈은 공백으로 바꾼다(저장 시 줄바꿈이 단계 구분자). */
    static List<String> steps(List<String> instructions) {
        List<String> steps = instructions.stream()
                .map(step -> step.replaceAll("\\R+", " ").strip())
                .filter(step -> !step.isEmpty())
                .toList();
        int joinedLength = steps.stream().mapToInt(String::length).sum() + Math.max(0, steps.size() - 1);
        if (steps.isEmpty() || joinedLength > MAX_INSTRUCTIONS_CHARS) {
            throw new ApiException(ErrorCode.RECIPE_TOO_LONG);
        }
        return steps;
    }
}
