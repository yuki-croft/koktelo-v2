import { describe, expect, it } from 'vitest'
import { COCKTAILS } from './cocktails'
import { matchPantry, PANTRY, PANTRY_GROUPS } from './pantry'

describe('재료 선택 창 데이터', () => {
  it('모든 재료는 도감 칵테일에 실제로 쓰이고 분류가 있다', () => {
    const used = new Set(COCKTAILS.flatMap((c) => c.ingredients.map((i) => i.name)))
    for (const p of PANTRY) {
      expect(used.has(p.name), p.name).toBe(true)
      expect(PANTRY_GROUPS).toContain(p.group)
    }
  })
  it('부족한 재료가 적은 잔부터 보여 준다', () => {
    const [best] = matchPantry(['진', '캄파리', '스위트 베르무트', '오렌지 껍질'])
    expect(best?.cocktail.slug).toBe('negroni')
    expect(best?.missing).toEqual([])
  })
  it('아무것도 안 고르면 결과가 없다', () => {
    expect(matchPantry([])).toEqual([])
  })
})
