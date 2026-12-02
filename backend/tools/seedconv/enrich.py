"""한국어 재료 데이터(data/ko/ingredients.ko.json)를 붙이고 칵테일 도수를 추정한다."""

from abv import estimate_abv


class EnrichmentError(ValueError):
    """한국어 데이터가 카탈로그와 맞지 않을 때."""


def enrich(catalog: dict[str, list[dict]], ko_data: dict[str, dict]) -> dict[str, list[dict]]:
    ingredients = _with_ko(catalog["ingredients"], ko_data)
    category_names = {c["id"]: c["name"] for c in catalog["ingredient_categories"]}
    lookup = {i["id"]: {"id": i["id"], "abv": i["abv"],
                        "category_name": category_names[i["category_id"]]} for i in ingredients}
    links_by_cocktail: dict[int, list[dict]] = {}
    for link in catalog["cocktail_ingredients"]:
        links_by_cocktail.setdefault(link["cocktail_id"], []).append(link)
    cocktails = []
    for cocktail in catalog["cocktails"]:
        abv = estimate_abv(links_by_cocktail.get(cocktail["id"], []), lookup)
        cocktails.append({**cocktail, "abv": abv, "abv_estimated": bool(abv)})
    return {**catalog, "ingredients": ingredients, "cocktails": cocktails}


def _with_ko(ingredients: list[dict], ko_data: dict[str, dict]) -> list[dict]:
    ids = {str(i["id"]) for i in ingredients}
    if ids != set(ko_data):
        raise EnrichmentError(f"한국어 데이터와 재료 id가 다릅니다: 없음 {sorted(ids - set(ko_data))}, "
                              f"남음 {sorted(set(ko_data) - ids)}")
    result = []
    for ingredient in ingredients:
        ko = ko_data[str(ingredient["id"])]
        if ko["nameEn"] != ingredient["name_en"]:
            raise EnrichmentError(f"재료 {ingredient['id']} 이름 불일치: {ko['nameEn']} ≠ {ingredient['name_en']}")
        if not ko["description"].strip():
            raise EnrichmentError(f"재료 {ingredient['id']} 설명이 비어 있습니다")
        result.append({**ingredient, "abv": ko["abv"], "description": ko["description"]})
    return result
