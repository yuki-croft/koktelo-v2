"""MySQL 시드를 Flyway V2(PostgreSQL) 데이터 마이그레이션으로 변환한다.

사용: python tools/seedconv/convert.py <원본 R__seed_cocktails.sql> <출력 V2__catalog_seed.sql>
한국어 재료 설명 · 도수는 data/ko/ingredients.ko.json에서 읽는다(backend 폴더 기준).
정리 기준(curation.py) 적용 후 검증(건수 · 참조 · slug 유일성)에 하나라도 실패하면 출력 파일을 쓰지 않고 종료 코드 1로 끝난다.
"""

import json
import sys
from pathlib import Path

from curate import CurationError, curate
from enrich import EnrichmentError, enrich
from mysql_values import SeedParseError, parse_insert, split_statements
from slugs import (COCKTAIL_CATEGORY_SLUGS, INGREDIENT_CATEGORY_SLUGS,
                   SlugAllocator, SlugError, category_slug)
from sql_writer import write_migration

EXPECTED_COUNTS = {"cocktails": 628, "ingredients": 345, "cocktail_ingredients": 2496}
EXPECTED_INGREDIENT_CATEGORIES = 9
KO_DATA_PATH = Path(__file__).resolve().parents[2] / "data" / "ko" / "ingredients.ko.json"


class SeedValidationError(ValueError):
    """변환 결과가 기대와 다를 때."""


def read_rows(seed_text: str) -> dict[str, list[dict]]:
    rows: dict[str, list[dict]] = {name: [] for name in EXPECTED_COUNTS}
    for number, statement in enumerate(split_statements(seed_text), start=1):
        if statement.startswith("DELETE FROM"):
            continue  # 원본의 재실행용 정리 문장. 새 스키마에서는 필요 없다.
        try:
            table, row = parse_insert(statement)
        except SeedParseError as error:
            raise SeedParseError(f"{number}번째 문장: {error}") from error
        if table not in rows:
            raise SeedValidationError(f"{number}번째 문장: 예상하지 못한 테이블 {table}")
        rows[table].append(row)
    return rows


def build_catalog(raw_rows: dict[str, list[dict]], ko_data: dict[str, dict]) -> dict[str, list[dict]]:
    _check_counts(raw_rows)
    rows = curate(raw_rows)
    cocktail_categories = _categories(rows["cocktails"], COCKTAIL_CATEGORY_SLUGS)
    ingredient_categories = _categories(rows["ingredients"], INGREDIENT_CATEGORY_SLUGS)
    if len(ingredient_categories) != EXPECTED_INGREDIENT_CATEGORIES:
        raise SeedValidationError(f"재료 분류 {len(ingredient_categories)}개 (기대 9개)")
    catalog = {
        "cocktail_categories": cocktail_categories,
        "ingredient_categories": ingredient_categories,
        "ingredients": _ingredients(rows["ingredients"], ingredient_categories),
        "cocktails": _cocktails(rows["cocktails"], cocktail_categories),
        "cocktail_ingredients": _links(rows),
    }
    _check_references(catalog)
    return enrich(catalog, ko_data)


def _check_counts(rows: dict[str, list[dict]]) -> None:
    for table, expected in EXPECTED_COUNTS.items():
        if len(rows[table]) != expected:
            raise SeedValidationError(f"{table} {len(rows[table])}행 (기대 {expected}행)")


def _categories(rows: list[dict], slug_table: dict[str, str]) -> list[dict]:
    used = {row["category_ko"] for row in rows}
    ordered = [name for name in slug_table if name in used]
    for name in used - set(ordered):
        category_slug(slug_table, name)  # 매핑에 없으면 SlugError
    return [{"id": i, "slug": slug_table[name], "name": name, "sort_order": i}
            for i, name in enumerate(ordered, start=1)]


def _ingredients(rows: list[dict], categories: list[dict]) -> list[dict]:
    category_ids = {c["name"]: c["id"] for c in categories}
    slugs = SlugAllocator()
    return [{
        "id": row["id"], "slug": slugs.allocate(row["name_en"]),
        "name_ko": row["name_ko"], "name_en": row["name_en"],
        "category_id": category_ids[row["category_ko"]],
        "is_alcoholic": row["is_alcoholic"], "image_url": row["image_path"],
    } for row in sorted(rows, key=lambda r: r["id"])]


def _cocktails(rows: list[dict], categories: list[dict]) -> list[dict]:
    category_ids = {c["name"]: c["id"] for c in categories}
    slugs = SlugAllocator()
    return [{
        "id": row["id"], "slug": slugs.allocate(row["name_en"]), "source": "official",
        "external_id": row["external_id"], "name_ko": row["name_ko"], "name_en": row["name_en"],
        "category_id": category_ids[row["category_ko"]], "glass_ko": row["glass_ko"],
        "is_alcoholic": row["is_alcoholic"], "description": row["summary_ko"],
        "instructions_ko": row["instructions_ko"], "instructions_en": row["instructions_en"],
        "image_url": row["image_path"],
    } for row in sorted(rows, key=lambda r: r["id"])]


def _links(rows: dict[str, list[dict]]) -> list[dict]:
    return [{
        "cocktail_id": row["cocktail_id"], "sort_order": row["sort_order"],
        "ingredient_id": row["ingredient_id"], "measure": row["measure_ko"],
        "measure_en": row["measure_en"],
    } for row in rows["cocktail_ingredients"]]


def _check_references(catalog: dict[str, list[dict]]) -> None:
    cocktail_ids = {c["id"] for c in catalog["cocktails"]}
    ingredient_ids = {i["id"] for i in catalog["ingredients"]}
    positions, pairs = set(), set()
    for link in catalog["cocktail_ingredients"]:
        if link["cocktail_id"] not in cocktail_ids or link["ingredient_id"] not in ingredient_ids:
            raise SeedValidationError(f"참조 없는 연결: {link}")
        position = (link["cocktail_id"], link["sort_order"])
        pair = (link["cocktail_id"], link["ingredient_id"])
        if position in positions or pair in pairs:
            raise SeedValidationError(f"중복 연결: {link}")
        positions.add(position)
        pairs.add(pair)


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print(__doc__, file=sys.stderr)
        return 2
    source, target = Path(argv[1]), Path(argv[2])
    try:
        ko_data = json.loads(KO_DATA_PATH.read_text(encoding="utf-8"))
        catalog = build_catalog(read_rows(source.read_text(encoding="utf-8")), ko_data)
    except (SeedParseError, SeedValidationError, SlugError, CurationError, EnrichmentError) as error:
        print(f"변환 실패: {error}", file=sys.stderr)
        return 1
    write_migration(target, catalog)
    summary = ", ".join(f"{name} {len(items)}" for name, items in catalog.items())
    print(f"변환 완료: {summary} → {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
