import { describe, expect, it } from 'vitest'
import { contrastRatio } from './contrast'

describe('contrastRatio', () => {
  it('흑백은 21:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
  })

  it('v1 기본 버튼(흰 글자 on #FF791B)은 2.62:1 — D-001 E2', () => {
    expect(contrastRatio('#ffffff', '#ff791b')).toBeCloseTo(2.62, 2)
  })

  it('형식이 틀리면 null', () => {
    expect(contrastRatio('red', '#ffffff')).toBeNull()
  })
})
