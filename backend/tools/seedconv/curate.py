"""원본 행에 정리 기준(curation.py)을 적용한다. 입력을 바꾸지 않고 새 목록을 돌려준다."""

from collections import Counter

from curation import EXCLUDED_DRINKS, INGREDIENT_MERGES


class CurationError(ValueError):
    """정리 기준이 원본 데이터와 맞지 않을 때."""


def curate(rows: dict[str, list[dict]]) -> dict[str, list[dict]]:
    excluded_ids = _excluded_cocktail_ids(rows["cocktails"])
    ingredients = _merge_ingredients(rows["ingredients"])
    links = _remap_links(rows["cocktail_ingredients"], excluded_ids)
    return {
        "cocktails": [c for c in rows["cocktails"] if c["id"] not in excluded_ids],
        "ingredients": ingredients,
        "cocktail_ingredients": links,
    }


def _excluded_cocktail_ids(cocktails: list[dict]) -> set[int]:
    names = Counter(c["name_en"] for c in cocktails)
    for name in EXCLUDED_DRINKS:
        if names[name] != 1:
            raise CurationError(f"제외 대상 {name!r}를 원본에서 {names[name]}번 찾았습니다 (기대 1번)")
    return {c["id"] for c in cocktails if c["name_en"] in EXCLUDED_DRINKS}


def _merge_ingredients(ingredients: list[dict]) -> list[dict]:
    ids = {i["id"] for i in ingredients}
    for removed, (kept, _reason) in INGREDIENT_MERGES.items():
        if removed not in ids or kept not in ids or kept in INGREDIENT_MERGES:
            raise CurationError(f"통합 기준이 원본과 맞지 않습니다: {removed} → {kept}")
    remaining = [dict(i) for i in ingredients if i["id"] not in INGREDIENT_MERGES]
    duplicated = [n for n, count in Counter(i["name_ko"] for i in remaining).items() if count > 1]
    if duplicated:
        raise CurationError(f"통합 후에도 한국어 이름이 겹칩니다: {duplicated}")
    return remaining


def _remap_links(links: list[dict], excluded_ids: set[int]) -> list[dict]:
    result, seen = [], set()
    for link in links:
        if link["cocktail_id"] in excluded_ids:
            continue
        kept = INGREDIENT_MERGES.get(link["ingredient_id"], (link["ingredient_id"], ""))[0]
        key = (link["cocktail_id"], kept)
        if key in seen:
            raise CurationError(f"통합 후 한 칵테일에 같은 재료가 두 번 들어갑니다: {key}")
        seen.add(key)
        result.append({**link, "ingredient_id": kept})
    return result
