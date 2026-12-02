"""MySQL 시드의 `INSERT INTO t (cols) VALUES (...)` 한 줄을 (테이블, {컬럼: 값})으로 읽는다.

지원하는 값: '문자열'('' 이스케이프), 정수, 소수, TRUE, FALSE, NULL.
백슬래시 이스케이프는 원본에 없으므로 만나면 오류로 처리한다(조용히 잘못 읽지 않기 위해).
"""

import re
from decimal import Decimal

INSERT_PATTERN = re.compile(r"^INSERT INTO (\w+) \(([^)]*)\) VALUES \(")
NUMBER_PATTERN = re.compile(r"-?\d+(\.\d+)?")
KEYWORDS = {"TRUE": True, "FALSE": False, "NULL": None}


class SeedParseError(ValueError):
    """시드 줄을 해석할 수 없을 때."""


def split_statements(text: str) -> list[str]:
    """따옴표 밖의 `;`에서 문장을 나눈다. 문자열 안의 줄바꿈과 `;`는 그대로 둔다."""
    statements, current, in_string, pos = [], [], False, 0
    while pos < len(text):
        ch = text[pos]
        if ch == "'":
            if in_string and text.startswith("''", pos):
                current.append("''")
                pos += 2
                continue
            in_string = not in_string
        if ch == ";" and not in_string:
            statements.append(_strip_comments("".join(current)))
            current = []
        else:
            current.append(ch)
        pos += 1
    if in_string:
        raise SeedParseError("파일 끝에서 문자열이 닫히지 않았습니다")
    tail = _strip_comments("".join(current))
    return [s for s in statements + [tail] if s]


def _strip_comments(statement: str) -> str:
    lines = statement.strip().split("\n")
    while lines and lines[0].lstrip().startswith("--"):
        lines.pop(0)
    return "\n".join(lines).strip()


def parse_insert(line: str) -> tuple[str, dict]:
    match = INSERT_PATTERN.match(line)
    if not match:
        raise SeedParseError(f"INSERT 형식이 아닙니다: {line[:80]}")
    table = match.group(1)
    columns = [c.strip() for c in match.group(2).split(",")]
    values, _ = _read_values(line, match.end())
    if len(columns) != len(values):
        raise SeedParseError(f"{table}: 컬럼 {len(columns)}개, 값 {len(values)}개")
    return table, dict(zip(columns, values))


def _read_values(text: str, pos: int) -> tuple[list, int]:
    values = []
    while True:
        pos = _skip_spaces(text, pos)
        value, pos = _read_one(text, pos)
        values.append(value)
        pos = _skip_spaces(text, pos)
        if pos >= len(text):
            raise SeedParseError("값 목록이 닫히지 않았습니다")
        if text[pos] == ")":
            return values, pos + 1
        if text[pos] != ",":
            raise SeedParseError(f"예상하지 못한 문자 {text[pos]!r} (위치 {pos})")
        pos += 1


def _read_one(text: str, pos: int):
    if text.startswith("'", pos):
        return _read_string(text, pos + 1)
    for keyword, value in KEYWORDS.items():
        if text.startswith(keyword, pos):
            return value, pos + len(keyword)
    number = NUMBER_PATTERN.match(text, pos)
    if number:
        raw = number.group(0)
        return (Decimal(raw) if "." in raw else int(raw)), number.end()
    raise SeedParseError(f"알 수 없는 값 (위치 {pos}): {text[pos:pos + 20]!r}")


def _read_string(text: str, pos: int) -> tuple[str, int]:
    chars = []
    while pos < len(text):
        ch = text[pos]
        if ch == "\\":
            raise SeedParseError("백슬래시 이스케이프는 지원하지 않습니다")
        if ch == "'":
            if text.startswith("''", pos):
                chars.append("'")
                pos += 2
                continue
            return "".join(chars), pos + 1
        chars.append(ch)
        pos += 1
    raise SeedParseError("문자열이 닫히지 않았습니다")


def _skip_spaces(text: str, pos: int) -> int:
    while pos < len(text) and text[pos] == " ":
        pos += 1
    return pos
