"""도수 추정 테스트. 실행: python -m unittest discover -s tools/seedconv"""

import unittest

from abv import estimate_abv, measure_to_ml

SPIRIT = {"id": 9, "category_name": "기주", "abv": 40}
MIXER = {"id": 5, "category_name": "탄산/믹서", "abv": 0}
LIME = {"id": 2, "category_name": "과일/가니쉬", "abv": 0}
SUGAR = {"id": 3, "category_name": "유제품/기타", "abv": 0}
BITTERS = {"id": 7, "category_name": "비터스", "abv": 44.7}
INGREDIENTS = {i["id"]: i for i in (SPIRIT, MIXER, LIME, SUGAR, BITTERS)}


def link(ingredient_id, measure):
    return {"ingredient_id": ingredient_id, "measure": measure}


class MeasureToMlTest(unittest.TestCase):
    def test_units(self):
        cases = {"45ml": 45, "60~90ml": 75, "1L": 1000, "750ml (1병)": 750, "2 대시": 2,
                 "1 1/2 파트": 45, "0.33 파트": 9.9, "1 스플래시": 7, "가득 채우기": 90,
                 "1/2개 착즙": 15, "2 스쿠프": 120, "1 병": 355, "3 방울": 0.15,
                 "2메저 (약 60ml)": 60, "1/3": 10}
        for measure, expected in cases.items():
            self.assertAlmostEqual(measure_to_ml(measure), expected, places=2, msg=measure)

    def test_unknown_amounts(self):
        for measure in ["적당량", "1", "2", "가니쉬용", "트위스트 1개", "기호에 맞게"]:
            self.assertIsNone(measure_to_ml(measure), measure)


class EstimateAbvTest(unittest.TestCase):
    def test_highball(self):
        # 보드카 45ml + 탄산수 가득(90ml) → 40×45/135 = 13.3
        links = [link(9, "45ml"), link(5, "가득 채우기"), link(2, "1 웨지")]
        self.assertEqual(estimate_abv(links, INGREDIENTS), 13.3)

    def test_ignores_solids_and_garnish(self):
        links = [link(9, "60ml"), link(3, "5ml (고운 입자)"), link(2, "30ml")]
        self.assertEqual(estimate_abv(links, INGREDIENTS), 40.0)

    def test_unknown_spirit_amount_gives_none(self):
        self.assertIsNone(estimate_abv([link(9, "적당량"), link(5, "90ml")], INGREDIENTS))

    def test_unknown_filler_amount_is_top_up(self):
        # 스크루드라이버: 보드카 60ml + 오렌지 주스 적당량(90ml) → 16.0
        self.assertEqual(estimate_abv([link(9, "60ml"), link(5, "적당량")], INGREDIENTS), 16.0)

    def test_squeezed_fruit_counts_as_juice(self):
        # 보드카 45ml + 라임 1/2개 착즙(15ml) → 30.0
        self.assertEqual(estimate_abv([link(9, "45ml"), link(2, "1/2개 착즙")], INGREDIENTS), 30.0)

    def test_unknown_non_filler_amount_is_skipped(self):
        self.assertEqual(estimate_abv([link(9, "30ml"), link(3, "적당량")], INGREDIENTS), 40.0)

    def test_non_alcoholic_drink_is_zero(self):
        self.assertEqual(estimate_abv([link(5, "200ml")], INGREDIENTS), 0.0)

    def test_no_alcohol_is_zero_even_without_amounts(self):
        self.assertEqual(estimate_abv([link(2, "1 웨지"), link(5, "1")], INGREDIENTS), 0.0)

    def test_unknown_bitters_amount_is_skipped(self):
        self.assertEqual(estimate_abv([link(9, "30ml"), link(7, "1 웨지")], INGREDIENTS), 40.0)

    def test_alcohol_without_any_volume_gives_none(self):
        self.assertIsNone(estimate_abv([link(7, "1 웨지")], INGREDIENTS))


if __name__ == "__main__":
    unittest.main()
