"""변환된 카탈로그 행을 PostgreSQL INSERT 문으로 쓴다."""

from decimal import Decimal
from pathlib import Path

BATCH_SIZE = 200
TABLE_ORDER = ["cocktail_categories", "ingredient_categories", "ingredients",
               "cocktails", "cocktail_ingredients"]
IDENTITY_TABLES = ["cocktail_categories", "ingredient_categories", "ingredients", "cocktails"]
HEADER = (
    "-- 자동 생성: backend/tools/seedconv/convert.py\n"
    "-- 원본: KokteloV2/backend db/seed/R__seed_cocktails.sql (TheCocktailDB 데이터, 한국어 번역 포함)\n"
    "-- 출처 표기: Recipe data and imagery: TheCocktailDB (https://www.thecocktaildb.com/)\n"
    "-- 직접 수정하지 말고 변환기를 다시 실행한다. 적용된 뒤에는 새 버전 마이그레이션으로 고친다.\n"
)


def sql_literal(value) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, Decimal)):
        return str(value)
    if isinstance(value, float):
        return format(Decimal(repr(value)).normalize(), "f")
    if isinstance(value, str):
        if "\x00" in value:
            raise ValueError("NUL 문자는 PostgreSQL 문자열에 넣을 수 없습니다")
        return "'" + value.replace("'", "''") + "'"
    raise TypeError(f"지원하지 않는 값 형식: {type(value).__name__}")


def insert_statements(table: str, rows: list[dict]) -> list[str]:
    if not rows:
        return []
    columns = list(rows[0].keys())
    statements = []
    for start in range(0, len(rows), BATCH_SIZE):
        batch = rows[start:start + BATCH_SIZE]
        values = ",\n".join(
            "(" + ", ".join(sql_literal(row[c]) for c in columns) + ")" for row in batch)
        statements.append(
            f"INSERT INTO koktelo.{table} ({', '.join(columns)}) VALUES\n{values};")
    return statements


def sequence_resets() -> list[str]:
    return [
        f"SELECT setval(pg_get_serial_sequence('koktelo.{table}', 'id'), "
        f"(SELECT max(id) FROM koktelo.{table}));"
        for table in IDENTITY_TABLES
    ]


def write_migration(target: Path, catalog: dict[str, list[dict]]) -> None:
    parts = [HEADER]
    for table in TABLE_ORDER:
        parts.extend(insert_statements(table, catalog[table]))
    parts.append("-- ID를 직접 넣었으므로 다음 자동 ID가 겹치지 않게 시퀀스를 맞춘다.")
    parts.extend(sequence_resets())
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text("\n\n".join(parts) + "\n", encoding="utf-8", newline="\n")
