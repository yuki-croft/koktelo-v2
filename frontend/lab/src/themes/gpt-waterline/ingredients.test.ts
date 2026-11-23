import { describe, expect, it } from 'vitest'
import { COCKTAILS } from '../../data/cocktails'
import { ME } from '../../data/community'
import { ingredientMatches, ingredientNote } from './ingredients'

describe('수면 재료 설명', () => {
  it('도감과 내 바에서 사용하는 재료 이름마다 설명이 있다', () => {
    const names = COCKTAILS.flatMap((drink) => [
      drink.base,
      ...drink.ingredients.map((item) => item.name),
    ])
    expect([...new Set([...names, ...ME.bar])].filter((name) => !ingredientNote(name))).toEqual([])
  })

  it('조사가 붙은 재료와 별칭을 찾고 칵테일 이름과 단어 일부를 건너뛴다', () => {
    const text = '사진을 고르고 버번에 콜드브루 원액을 넣는다. 아페롤 스프리츠에는 얼음을 쓴다.'
    expect(ingredientMatches(text).map(([word]) => word)).toEqual(['버번', '콜드브루 원액', '얼음'])
    expect(ingredientNote('버번')?.name).toBe('버번 위스키')
  })
})
