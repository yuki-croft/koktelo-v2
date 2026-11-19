import { describe, expect, it } from 'vitest'
import { DEFAULT_LAYOUT, layoutCode, layoutParam, readLayoutParam, resolveLayout, sanitizeLayout } from './layout'

describe('페이지 구조', () => {
  it('모르는 페이지 · 구조는 버린다', () => {
    expect(sanitizeLayout({ cocktails: 'index', community: 'nope', bogus: 'grid' })).toEqual({ cocktails: 'index' })
    expect(sanitizeLayout('x')).toEqual({})
  })

  it('주소로 오가도 같다', () => {
    const l = { cocktails: 'rows', login: 'split' } as const
    expect(readLayoutParam(layoutParam(l))).toEqual(l)
    expect(readLayoutParam('me.aside~write.zzz')).toEqual({ me: 'aside' })
  })

  it('기본 < 후보 < 바꿔 보기 순으로 덮고, 후보에 붙일 조각은 기본과 다른 것만', () => {
    const l = resolveLayout({ community: 'split', me: 'aside' }, { me: 'stack' })
    expect(l).toEqual({ ...DEFAULT_LAYOUT, community: 'split' })
    expect(layoutCode(l)).toBe(["  layout: {", "    community: 'split',", '  },'].join('\n'))
    expect(layoutCode(DEFAULT_LAYOUT)).toContain('기본 구조')
  })
})
