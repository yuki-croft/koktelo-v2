"""TheCocktailDB에서 재료 원문(설명 · 종류 · 알코올 여부 · 도수)을 받아 JSON으로 저장한다.

사용 (backend 폴더에서):
    python tools/thecocktaildb/fetch_ingredients.py
입력: data/thecocktaildb/ingredients-to-fetch.json (변환기가 만든 재료 330개 목록)
출력: data/thecocktaildb/ingredients.raw.json

표준 라이브러리만 쓴다. 개발 키 1을 쓰며, 요청 사이에 간격을 둔다.
이미 받은 재료는 건너뛰므로 중간에 끊겨도 다시 실행하면 이어서 받는다.
"""

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API_URL = "https://www.thecocktaildb.com/api/json/v1/1/search.php?i="
INPUT_PATH = Path("data/thecocktaildb/ingredients-to-fetch.json")
OUTPUT_PATH = Path("data/thecocktaildb/ingredients.raw.json")
REQUEST_INTERVAL_SECONDS = 0.5
MAX_ATTEMPTS = 3
TIMEOUT_SECONDS = 15
KEPT_FIELDS = ("idIngredient", "strIngredient", "strDescription", "strType", "strAlcohol", "strABV")


def fetch_one(name: str) -> dict | None:
    url = API_URL + urllib.parse.quote(name)
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(url, timeout=TIMEOUT_SECONDS) as response:
                body = json.loads(response.read().decode("utf-8"))
            found = body.get("ingredients") or []
            return {k: found[0].get(k) for k in KEPT_FIELDS} if found else None
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
            if attempt == MAX_ATTEMPTS:
                raise
            print(f"  재시도 {attempt}/{MAX_ATTEMPTS - 1}: {name} ({error})", file=sys.stderr)
            time.sleep(REQUEST_INTERVAL_SECONDS * 4 * attempt)
    return None


def fetch_with_aliases(item: dict) -> dict:
    for query in [item["nameEn"], *item["aliases"]]:
        found = fetch_one(query)
        time.sleep(REQUEST_INTERVAL_SECONDS)
        if found:
            return {"id": item["id"], "query": query, "ingredient": found}
    return {"id": item["id"], "query": None, "ingredient": None}


def load_existing() -> dict[int, dict]:
    if not OUTPUT_PATH.exists():
        return {}
    return {row["id"]: row for row in json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))}


def save(results: dict[int, dict]) -> None:
    ordered = [results[key] for key in sorted(results)]
    OUTPUT_PATH.write_text(json.dumps(ordered, ensure_ascii=False, indent=1), encoding="utf-8")


def main() -> int:
    if not INPUT_PATH.exists():
        print(f"입력 파일이 없습니다: {INPUT_PATH} (backend 폴더에서 실행하세요)", file=sys.stderr)
        return 2
    items = json.loads(INPUT_PATH.read_text(encoding="utf-8"))
    results = load_existing()
    pending = [item for item in items if item["id"] not in results]
    print(f"전체 {len(items)}개 · 받을 것 {len(pending)}개")
    try:
        for index, item in enumerate(pending, start=1):
            results[item["id"]] = fetch_with_aliases(item)
            if index % 20 == 0:
                save(results)
                print(f"  {index}/{len(pending)}")
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
        save(results)
        print(f"중단됨: {error}. 다시 실행하면 이어서 받습니다.", file=sys.stderr)
        return 1
    save(results)
    missing = sum(1 for row in results.values() if row["ingredient"] is None)
    print(f"완료: {len(results)}개 저장, TheCocktailDB에 없는 재료 {missing}개 → {OUTPUT_PATH}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
