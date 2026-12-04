// 실행: npm test (node --test, Node 22.18 이상은 TS 타입을 지워서 바로 실행한다)
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  MAX_RECIPE_INGREDIENTS,
  mergeRecipeLines,
  pickedFromLines,
  togglePicked,
  type RecipeLine,
} from './recipeLines.ts'

const line = (slug: string, amount = 30, unit = 'ml'): RecipeLine => ({
  key: `k-${slug}`,
  ingredientSlug: slug,
  ingredientName: slug.toUpperCase(),
  amount,
  unit,
})
const counter = () => {
  let n = 0
  return () => `new-${++n}`
}

describe('mergeRecipeLines', () => {
  it('남은 재료는 분량 · 단위 · key를 지키고 원래 순서를 유지한다', () => {
    const lines = [line('gin', 45), line('lime', 20, 'ml'), line('soda', 1, 'top')]
    const merged = mergeRecipeLines(
      lines,
      [
        { slug: 'soda', name: 'SODA' },
        { slug: 'gin', name: 'GIN' },
      ],
      counter(),
    )
    assert.deepEqual(
      merged.map(({ key, amount, unit }) => [key, amount, unit]),
      [
        ['k-gin', 45, 'ml'],
        ['k-soda', 1, 'top'],
      ],
    )
  })

  it('새로 고른 재료는 고른 순서대로 뒤에 붙고 분량은 비워 둔다', () => {
    const merged = mergeRecipeLines(
      [line('gin')],
      [
        { slug: 'gin', name: 'GIN' },
        { slug: 'tonic', name: '토닉' },
        { slug: 'lime', name: '라임' },
      ],
      counter(),
    )
    assert.deepEqual(
      merged.map(({ key, ingredientSlug, ingredientName, amount, unit }) => [
        key,
        ingredientSlug,
        ingredientName,
        amount,
        unit,
      ]),
      [
        ['k-gin', 'gin', 'GIN', 30, 'ml'],
        ['new-1', 'tonic', '토닉', 0, 'ml'],
        ['new-2', 'lime', '라임', 0, 'ml'],
      ],
    )
  })

  it('빈 줄과 해제한 재료를 지운다', () => {
    const empty: RecipeLine = { key: 'blank', ingredientSlug: '', amount: 0, unit: 'ml' }
    assert.deepEqual(mergeRecipeLines([empty, line('gin')], [], counter()), [])
  })

  it('같은 재료가 두 줄이면 첫 줄만 남긴다', () => {
    const merged = mergeRecipeLines(
      [line('gin', 45), { ...line('gin', 10), key: 'dup' }],
      [{ slug: 'gin', name: 'GIN' }],
      counter(),
    )
    assert.deepEqual(
      merged.map(({ key }) => key),
      ['k-gin'],
    )
  })

  it(`${MAX_RECIPE_INGREDIENTS}개를 넘기지 않는다`, () => {
    const picked = Array.from({ length: MAX_RECIPE_INGREDIENTS + 5 }, (_, i) => ({
      slug: `s${i}`,
      name: `S${i}`,
    }))
    assert.equal(mergeRecipeLines([], picked, counter()).length, MAX_RECIPE_INGREDIENTS)
  })
})

describe('pickedFromLines', () => {
  it('빈 줄과 중복을 빼고 이름이 없으면 slug를 쓴다', () => {
    const lines: RecipeLine[] = [
      { key: 'a', ingredientSlug: '', amount: 0, unit: 'ml' },
      line('gin'),
      { key: 'b', ingredientSlug: 'gin', amount: 1, unit: 'ml' },
      { key: 'c', ingredientSlug: 'lime', amount: 1, unit: 'ml' },
    ]
    assert.deepEqual(pickedFromLines(lines), [
      { slug: 'gin', name: 'GIN' },
      { slug: 'lime', name: 'lime' },
    ])
  })
})

describe('togglePicked', () => {
  it('없으면 담고 있으면 뺀다', () => {
    const gin = { slug: 'gin', name: 'GIN' }
    const on = togglePicked([], gin)
    assert.deepEqual(on, [gin])
    assert.deepEqual(togglePicked(on, gin), [])
  })

  it('상한에 닿으면 더 담지 않지만 빼기는 된다', () => {
    const full = Array.from({ length: MAX_RECIPE_INGREDIENTS }, (_, i) => ({
      slug: `s${i}`,
      name: `S${i}`,
    }))
    assert.equal(togglePicked(full, { slug: 'extra', name: 'X' }).length, MAX_RECIPE_INGREDIENTS)
    assert.equal(togglePicked(full, { slug: 's0', name: 'S0' }).length, MAX_RECIPE_INGREDIENTS - 1)
  })
})
