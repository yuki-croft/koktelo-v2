import { describe, expect, it } from 'vitest'
import { chooseCandidate, readSelection, selectionSearch } from './selection'

describe('비교 후보 선택', () => {
  it('잘못된 링크에서도 유효한 서로 다른 후보를 연다', () => {
    expect(readSelection('?a=missing&b=missing')).toEqual({
      first: 'thin-glass',
      second: 'soft-frost',
      compare: true,
    })
    expect(readSelection('?a=metal-clear&b=metal-clear').second).not.toBe('metal-clear')
  })
  it('상대 후보를 고르면 두 안을 교환해 같은 안 비교를 피한다', () => {
    const selection = { first: 'thin-glass', second: 'solid-fluid', compare: true } as const
    expect(chooseCandidate(selection, 'first', 'solid-fluid')).toEqual({
      first: 'solid-fluid',
      second: 'thin-glass',
      compare: true,
    })
    expect(chooseCandidate(selection, 'second', 'thin-glass')).toEqual({
      first: 'solid-fluid',
      second: 'thin-glass',
      compare: true,
    })
  })
  it('단일 보기와 선택을 링크로 왕복할 수 있다', () => {
    const selection = { first: 'metal-clear', second: 'soft-frost', compare: false } as const
    expect(readSelection(selectionSearch(selection))).toEqual(selection)
  })
})
