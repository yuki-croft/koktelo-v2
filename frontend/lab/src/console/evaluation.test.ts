import { describe, expect, it } from 'vitest'
import { parseBook, setGrade, setNote, toMarkdown } from './evaluation'

const THEMES = [
  { id: 'base', name: '기준선' },
  { id: 'claude-score', name: '지시문 악보' },
]

describe('평가 메모', () => {
  it('같은 등급을 다시 누르면 지워진다', () => {
    let book = setGrade({}, 'base', 2, '약함')
    expect(book.base?.grades[2]).toBe('약함')
    book = setGrade(book, 'base', 2, '약함')
    expect(book.base?.grades[2]).toBeUndefined()
  })

  it('저장된 글이 깨졌거나 모르는 값이면 버린다', () => {
    expect(parseBook('{not json')).toEqual({})
    expect(parseBook(JSON.stringify({ base: { grades: { 1: '좋음', 2: '최고', 99: '약함' }, note: 3 } }))).toEqual({
      base: { grades: { 1: '좋음' }, note: '' },
    })
  })

  it('토론용 글은 평가한 후보만, 표를 깨는 글자는 바꿔 담는다', () => {
    const book = setNote(setGrade({}, 'claude-score', 7, '약함'), 'claude-score', '악보 은유가 낯섦 | 길 찾기\n느림')
    const md = toMarkdown(book, THEMES, '2026-11-19')
    expect(md).toContain('#### 사용자 평가 · 2026-11-19')
    expect(md).not.toContain('기준선')
    expect(md).toContain('| 지시문 악보 (`claude-score`) | · | · | · | · | · | · | 약함 | · | · | 악보 은유가 낯섦 \\| 길 찾기 / 느림 |')
    expect(toMarkdown({}, THEMES, 'x')).toContain('없습니다')
  })
})
