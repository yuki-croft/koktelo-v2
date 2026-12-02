"""정리 기준 적용 테스트. 실행: python -m unittest discover -s tools/seedconv"""

import unittest
from unittest import mock

import curate
from curate import CurationError


def rows(cocktails, ingredients, links):
    return {"cocktails": cocktails, "ingredients": ingredients, "cocktail_ingredients": links}


INGREDIENTS = [{"id": 1, "name_ko": "화이트 럼"}, {"id": 2, "name_ko": "라임"},
               {"id": 3, "name_ko": "화이트 럼 (중복)"}]


class CurateTest(unittest.TestCase):
    def setUp(self):
        patches = [mock.patch.object(curate, "EXCLUDED_DRINKS", {"Smoothie": "smoothie"}),
                   mock.patch.object(curate, "INGREDIENT_MERGES", {3: (1, "test")})]
        for patch in patches:
            patch.start()
            self.addCleanup(patch.stop)

    def test_excludes_drink_and_its_links_and_remaps_merged_ingredient(self):
        result = curate.curate(rows(
            [{"id": 10, "name_en": "Mojito"}, {"id": 11, "name_en": "Smoothie"}],
            INGREDIENTS,
            [{"cocktail_id": 10, "ingredient_id": 3}, {"cocktail_id": 11, "ingredient_id": 2}]))
        self.assertEqual([c["id"] for c in result["cocktails"]], [10])
        self.assertEqual([i["id"] for i in result["ingredients"]], [1, 2])
        self.assertEqual(result["cocktail_ingredients"], [{"cocktail_id": 10, "ingredient_id": 1}])

    def test_missing_excluded_drink_stops(self):
        with self.assertRaises(CurationError):
            curate.curate(rows([{"id": 10, "name_en": "Mojito"}], INGREDIENTS, []))

    def test_same_ingredient_twice_after_merge_stops(self):
        with self.assertRaises(CurationError):
            curate.curate(rows(
                [{"id": 11, "name_en": "Smoothie"}, {"id": 10, "name_en": "Mojito"}], INGREDIENTS,
                [{"cocktail_id": 10, "ingredient_id": 1}, {"cocktail_id": 10, "ingredient_id": 3}]))

    def test_duplicate_korean_name_after_merge_stops(self):
        ingredients = INGREDIENTS + [{"id": 4, "name_ko": "라임"}]
        with self.assertRaises(CurationError):
            curate.curate(rows([{"id": 11, "name_en": "Smoothie"}], ingredients, []))


if __name__ == "__main__":
    unittest.main()
