"""재료 도수와 계량으로 칵테일 도수를 추정한다(사용자 결정 2026-12-02: 희석 미반영).

추정 도수 = Σ(재료 ml × 재료 도수) ÷ Σ(재료 ml)
- 부피에 넣지 않는 재료: 장식 · 과일 · 허브(과일/가니쉬 분류), 얼음, 가루 · 향신료 같은 고체.
- '1개 착즙'처럼 과일을 짜 넣는 계량은 과일/가니쉬 분류여도 즙으로 보고 부피에 넣는다.
- 잔을 채우는 재료(주스 · 탄산/믹서 · 와인/베르무트 · 맥주류)의 양이 '적당량'처럼 정해지지 않으면 90ml로 본다.
- '1/3'처럼 분수만 적힌 계량은 파트(비율)로 본다. 정수만 적힌 계량(예: '1')은 단위를 알 수 없다.
- 비터스는 양이 불분명해도 몇 방울 수준이라 계산에서 뺀다.
- 그 밖에 술 재료의 양을 알 수 없으면 추정하지 않고 None을 돌려준다. 술이 아닌 재료는 부피에서 뺀다.
- 술 재료가 하나도 없으면 0을 돌려준다.
"""

import re
from fractions import Fraction

PART_ML = 30          # 파트 단위가 ml과 섞일 때 1파트를 30ml로 본다
DASH_ML = 1
DROP_ML = 0.05
SPLASH_ML = 7
TOP_UP_ML = 90        # '가득 채우기' · '글라스 가득'
SQUEEZED_FRUIT_ML = 30  # '1개 착즙'
SCOOP_ML = 60
CONTAINER_ML = 355    # '1 병' · '1 캔'
NON_VOLUME_CATEGORY = "과일/가니쉬"
BITTERS_CATEGORY = "비터스"
FILLER_CATEGORIES = frozenset({"주스", "탄산/믹서", "와인/베르무트"})
BEER_LIKE_INGREDIENT_IDS = frozenset({193, 194, 201, 207, 208, 256, 269})  # 기주 분류의 맥주 · 사이더
# 유제품/기타 분류 가운데 부피에 넣지 않는 고체 · 가루 · 얼음 (재료 id)
SOLID_INGREDIENT_IDS = frozenset({
    3, 17, 23, 24, 38, 66, 127, 128, 131, 138, 139, 140, 143, 146, 157, 166,
    172, 178, 215, 245, 251, 289, 304, 328,
})

NUMBER = r"(\d+(?:\.\d+)?|\d+/\d+|\d+ \d+/\d+)"
ML_PATTERN = re.compile(rf"^{NUMBER}(?:\s*[~-]\s*{NUMBER})?\s*(ml|L|g)\b")
UNIT_PATTERNS = [
    (re.compile(rf"^{NUMBER}\s*파트"), PART_ML),
    (re.compile(rf"^{NUMBER}\s*대시"), DASH_ML),
    (re.compile(rf"^{NUMBER}(?:\s*-\s*\d+)?\s*방울"), DROP_ML),
    (re.compile(rf"^{NUMBER}\s*스플래시"), SPLASH_ML),
    (re.compile(rf"^{NUMBER}\s*스쿠프"), SCOOP_ML),
    (re.compile(rf"^{NUMBER}\s*(?:병|캔)"), CONTAINER_ML),
    (re.compile(rf"^{NUMBER}개\s*착즙"), SQUEEZED_FRUIT_ML),
]
TOP_UP_WORDS = ("가득 채우기", "글라스 가득")
APPROX_ML_PATTERN = re.compile(r"약\s*(\d+(?:\.\d+)?)\s*ml")
BARE_FRACTION_PATTERN = re.compile(r"^(\d+/\d+)$")


def to_number(text: str) -> float:
    whole, _, rest = text.partition(" ")
    if rest:
        return float(int(whole) + Fraction(rest))
    return float(Fraction(text))


def measure_to_ml(measure: str) -> float | None:
    """한국어 계량을 ml로 바꾼다. 양을 알 수 없으면 None."""
    text = measure.strip()
    match = ML_PATTERN.match(text)
    if match:
        low = to_number(match.group(1))
        high = to_number(match.group(2)) if match.group(2) else low
        factor = 1000 if match.group(3) == "L" else 1
        return (low + high) / 2 * factor
    for pattern, unit_ml in UNIT_PATTERNS:
        match = pattern.match(text)
        if match:
            return to_number(match.group(1)) * unit_ml
    if any(word in text for word in TOP_UP_WORDS):
        return TOP_UP_ML
    approx = APPROX_ML_PATTERN.search(text)
    if approx:
        return float(approx.group(1))
    fraction = BARE_FRACTION_PATTERN.match(text)
    if fraction:
        return to_number(fraction.group(1)) * PART_ML
    return None


def counts_as_volume(ingredient: dict, measure: str) -> bool:
    if "착즙" in measure:
        return True
    return (ingredient["category_name"] != NON_VOLUME_CATEGORY
            and ingredient["id"] not in SOLID_INGREDIENT_IDS)


def is_filler(ingredient: dict) -> bool:
    return (ingredient["category_name"] in FILLER_CATEGORIES
            or ingredient["id"] in BEER_LIKE_INGREDIENT_IDS)


def estimate_abv(links: list[dict], ingredients: dict[int, dict]) -> float | None:
    """links: [{ingredient_id, measure}], ingredients: id → {id, category_name, abv}."""
    if not any(ingredients[link["ingredient_id"]]["abv"] > 0 for link in links):
        return 0.0
    total_ml = alcohol_ml = 0.0
    for link in links:
        ingredient = ingredients[link["ingredient_id"]]
        alcoholic = ingredient["abv"] > 0
        if not alcoholic and not counts_as_volume(ingredient, link["measure"]):
            continue
        ml = measure_to_ml(link["measure"])
        if ml is None and is_filler(ingredient):
            ml = TOP_UP_ML
        if ml is None:
            if alcoholic and ingredient["category_name"] != BITTERS_CATEGORY:
                return None
            continue
        total_ml += ml
        alcohol_ml += ml * ingredient["abv"] / 100
    if total_ml == 0:
        return None
    return round(alcohol_ml / total_ml * 100, 1)
