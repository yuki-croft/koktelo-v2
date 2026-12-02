"""변환기 단위 테스트. 실행: python -m unittest discover -s tools/seedconv"""

import unittest
from decimal import Decimal

from convert import SeedValidationError, _categories, _check_references
from mysql_values import SeedParseError, parse_insert, split_statements
from slugs import (COCKTAIL_CATEGORY_SLUGS, SlugAllocator, SlugError, slugify)
from sql_writer import sql_literal


class ParseInsertTest(unittest.TestCase):
    def test_reads_strings_numbers_keywords(self):
        table, row = parse_insert(
            "INSERT INTO t (a, b, c, d, e) VALUES (1, 'it''s', TRUE, NULL, 1.5) "
            "ON DUPLICATE KEY UPDATE a = VALUES(a);")
        self.assertEqual(table, "t")
        self.assertEqual(row, {"a": 1, "b": "it's", "c": True, "d": None, "e": Decimal("1.5")})

    def test_keeps_korean_comma_and_parenthesis_inside_string(self):
        _, row = parse_insert("INSERT INTO t (a) VALUES ('설탕, 라임 (착즙)');")
        self.assertEqual(row["a"], "설탕, 라임 (착즙)")

    def test_regression_multiline_string_with_semicolon(self):
        # 회귀: 원본 351행(Old Fashioned)처럼 조주법에 줄바꿈이 있으면 줄 단위 읽기가 실패했다.
        text = ("-- 머리말\n\nINSERT INTO t (a) VALUES ('첫 줄;\n둘째 줄') ON DUPLICATE KEY UPDATE a = VALUES(a);\n"
                "DELETE FROM t;\nINSERT INTO t (a) VALUES ('x');\n")
        statements = split_statements(text)
        self.assertEqual(len(statements), 3)
        self.assertEqual(parse_insert(statements[0])[1]["a"], "첫 줄;\n둘째 줄")
        self.assertTrue(statements[1].startswith("DELETE FROM"))

    def test_split_rejects_unclosed_string_at_end(self):
        with self.assertRaises(SeedParseError):
            split_statements("INSERT INTO t (a) VALUES ('abc);")

    def test_rejects_column_value_mismatch(self):
        with self.assertRaises(SeedParseError):
            parse_insert("INSERT INTO t (a, b) VALUES (1);")

    def test_rejects_backslash_escape(self):
        with self.assertRaises(SeedParseError):
            parse_insert("INSERT INTO t (a) VALUES ('a\\'b');")

    def test_rejects_unclosed_string(self):
        with self.assertRaises(SeedParseError):
            parse_insert("INSERT INTO t (a) VALUES ('abc")


class SlugTest(unittest.TestCase):
    def test_strips_accents_and_symbols(self):
        self.assertEqual(slugify("Piña Colada"), "pina-colada")
        self.assertEqual(slugify("  A.D.M. (After Dinner Mint) "), "a-d-m-after-dinner-mint")

    def test_allocator_suffixes_duplicates(self):
        allocator = SlugAllocator()
        names = ["Mojito", "mojito", "MOJITO!"]
        self.assertEqual([allocator.allocate(n) for n in names],
                         ["mojito", "mojito-2", "mojito-3"])

    def test_empty_slug_is_error(self):
        with self.assertRaises(SlugError):
            slugify("모히토")


class CategoryTest(unittest.TestCase):
    def test_orders_by_mapping_and_ids_from_one(self):
        rows = [{"category_ko": "샷"}, {"category_ko": "클래식 칵테일"}, {"category_ko": "샷"}]
        result = _categories(rows, COCKTAIL_CATEGORY_SLUGS)
        self.assertEqual([(c["id"], c["slug"]) for c in result],
                         [(1, "classic-cocktail"), (2, "shot")])

    def test_unknown_category_stops_conversion(self):
        with self.assertRaises(SlugError):
            _categories([{"category_ko": "새 분류"}], COCKTAIL_CATEGORY_SLUGS)


class ReferenceTest(unittest.TestCase):
    def catalog(self, links):
        return {"cocktails": [{"id": 1}], "ingredients": [{"id": 1}, {"id": 2}],
                "cocktail_ingredients": links}

    def test_duplicate_position_is_error(self):
        links = [{"cocktail_id": 1, "sort_order": 1, "ingredient_id": 1},
                 {"cocktail_id": 1, "sort_order": 1, "ingredient_id": 2}]
        with self.assertRaises(SeedValidationError):
            _check_references(self.catalog(links))

    def test_missing_ingredient_is_error(self):
        links = [{"cocktail_id": 1, "sort_order": 1, "ingredient_id": 99}]
        with self.assertRaises(SeedValidationError):
            _check_references(self.catalog(links))


class SqlLiteralTest(unittest.TestCase):
    def test_escapes_quotes_and_keeps_backslash(self):
        self.assertEqual(sql_literal("it's \\n"), "'it''s \\n'")

    def test_null_bool_number(self):
        self.assertEqual([sql_literal(None), sql_literal(False), sql_literal(3)],
                         ["NULL", "FALSE", "3"])

    def test_float_without_exponent(self):
        self.assertEqual([sql_literal(13.3), sql_literal(40.0), sql_literal(75.5)], ["13.3", "40", "75.5"])

    def test_rejects_nul(self):
        with self.assertRaises(ValueError):
            sql_literal("a\x00b")


if __name__ == "__main__":
    unittest.main()
