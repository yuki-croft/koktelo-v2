"""영문 이름에서 URL slug를 만든다. 같은 입력 순서면 항상 같은 결과가 나온다."""

import re
import unicodedata

NON_ALNUM = re.compile(r"[^a-z0-9]+")

# 시드의 한국어 분류 → slug. 표에 없는 분류가 나오면 변환을 멈춘다(조용히 새 slug를 만들지 않음).
COCKTAIL_CATEGORY_SLUGS = {
    "클래식 칵테일": "classic-cocktail",
    "칵테일": "cocktail",
    "샷": "shot",
    "펀치 / 파티 드링크": "punch-party-drink",
    "커피 / 티": "coffee-tea",
    "쉐이크": "shake",
    "맥주": "beer",
    "수제 리큐어": "homemade-liqueur",
    "소프트 드링크": "soft-drink",
    "코코아": "cocoa",
    "기타": "other",
}

INGREDIENT_CATEGORY_SLUGS = {
    "기주": "base-spirit",
    "리큐어": "liqueur",
    "와인/베르무트": "wine-vermouth",
    "비터스": "bitters",
    "시럽": "syrup",
    "주스": "juice",
    "탄산/믹서": "soda-mixer",
    "과일/가니쉬": "fruit-garnish",
    "유제품/기타": "dairy-other",
}


class SlugError(ValueError):
    """slug를 만들 수 없을 때."""


def slugify(name: str) -> str:
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    slug = NON_ALNUM.sub("-", ascii_name.lower()).strip("-")
    if not slug:
        raise SlugError(f"slug로 바꿀 수 있는 문자가 없습니다: {name!r}")
    return slug


class SlugAllocator:
    """겹치는 slug에는 -2, -3을 붙인다."""

    def __init__(self) -> None:
        self._used: set[str] = set()

    def allocate(self, name: str) -> str:
        base = slugify(name)
        candidate, suffix = base, 2
        while candidate in self._used:
            candidate = f"{base}-{suffix}"
            suffix += 1
        self._used.add(candidate)
        return candidate


def category_slug(table: dict[str, str], name: str) -> str:
    if name not in table:
        raise SlugError(f"매핑에 없는 분류입니다: {name!r}")
    return table[name]
