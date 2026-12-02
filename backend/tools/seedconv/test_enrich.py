"""한국어 데이터 결합 테스트. 실행: python -m unittest discover -s tools/seedconv"""

import unittest

from enrich import EnrichmentError, enrich

CATALOG = {
    "ingredient_categories": [{"id": 1, "name": "기주"}, {"id": 2, "name": "탄산/믹서"}],
    "ingredients": [{"id": 9, "name_en": "Vodka", "category_id": 1},
                    {"id": 5, "name_en": "Soda water", "category_id": 2}],
    "cocktails": [{"id": 1, "slug": "vodka-soda"}],
    "cocktail_ingredients": [{"cocktail_id": 1, "ingredient_id": 9, "measure": "45ml"},
                             {"cocktail_id": 1, "ingredient_id": 5, "measure": "가득 채우기"}],
}
KO = {"9": {"nameEn": "Vodka", "description": "보드카", "abv": 40},
      "5": {"nameEn": "Soda water", "description": "탄산수", "abv": 0}}


class EnrichTest(unittest.TestCase):
    def test_adds_description_and_estimated_abv(self):
        result = enrich(CATALOG, KO)
        self.assertEqual(result["ingredients"][0]["description"], "보드카")
        self.assertEqual(result["cocktails"][0]["abv"], 13.3)
        self.assertTrue(result["cocktails"][0]["abv_estimated"])

    def test_missing_ingredient_data_stops(self):
        with self.assertRaises(EnrichmentError):
            enrich(CATALOG, {"9": KO["9"]})

    def test_name_mismatch_stops(self):
        with self.assertRaises(EnrichmentError):
            enrich(CATALOG, {**KO, "9": {**KO["9"], "nameEn": "Gin"}})


if __name__ == "__main__":
    unittest.main()
