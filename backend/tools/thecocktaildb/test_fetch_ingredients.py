"""수집 스크립트 테스트(네트워크 없음). 실행: python -m unittest discover -s tools/thecocktaildb"""

import unittest
from unittest import mock

import fetch_ingredients as fetch


class FetchWithAliasesTest(unittest.TestCase):
    def test_falls_back_to_alias_when_main_name_missing(self):
        answers = {"Whiskey": None, "Whisky": {"strIngredient": "Whisky"}}
        with mock.patch.object(fetch, "fetch_one", side_effect=lambda q: answers[q]), \
                mock.patch.object(fetch.time, "sleep"):
            row = fetch.fetch_with_aliases({"id": 198, "nameEn": "Whiskey", "aliases": ["Whisky"]})
        self.assertEqual(row, {"id": 198, "query": "Whisky", "ingredient": {"strIngredient": "Whisky"}})

    def test_records_none_when_nothing_found(self):
        with mock.patch.object(fetch, "fetch_one", return_value=None), \
                mock.patch.object(fetch.time, "sleep"):
            row = fetch.fetch_with_aliases({"id": 1, "nameEn": "Nope", "aliases": []})
        self.assertEqual(row, {"id": 1, "query": None, "ingredient": None})


if __name__ == "__main__":
    unittest.main()
