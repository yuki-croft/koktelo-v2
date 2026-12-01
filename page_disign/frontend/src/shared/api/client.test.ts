import { describe, expect, it } from 'vitest'
import { toSearchParams } from './client'

describe('toSearchParams', () => {
  it('빈 값은 빼고 배열은 쉼표로 잇는다', () => {
    expect(
      toSearchParams({
        q: '모히토',
        page: 0,
        empty: '',
        none: undefined,
        tags: ['summer', 'party'],
      }),
    ).toBe('?q=%EB%AA%A8%ED%9E%88%ED%86%A0&page=0&tags=summer%2Cparty')
  })

  it('범위 객체는 key:min-max 쉼표 구분 (CocktailListQuery.flavor)', () => {
    expect(toSearchParams({ flavor: { sweet: [0, 2], sour: [3, 5] } })).toBe(
      '?flavor=sweet%3A0-2%2Csour%3A3-5',
    )
  })

  it('쿼리가 없거나 전부 비면 빈 문자열', () => {
    expect(toSearchParams(undefined)).toBe('')
    expect(toSearchParams({ tags: [] })).toBe('')
  })
})
