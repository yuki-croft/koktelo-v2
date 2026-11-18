import { describe, expect, it } from 'vitest'
import { scrollTargetFor, sectionAt } from './scrollSpy'

describe('sectionAt', () => {
  const line = 80

  it('기준선에 닿은 마지막 제목이 현재 섹션', () => {
    expect(sectionAt([-400, -100, 60, 500], line, false)).toBe(2)
  })

  it('탭 이동으로 제목을 기준선에 맞추면 그 섹션 — 이동과 추적이 같은 선 (GPT D-009 M-2 P1)', () => {
    expect(sectionAt([-600, -300, -40, line], line, false)).toBe(3)
  })

  it('소수점 · 1px 어긋남은 허용 오차 안', () => {
    expect(sectionAt([-600, -300, -40, line + 1.6], line, false)).toBe(3)
    expect(sectionAt([-600, -300, -40, line + 9], line, false)).toBe(2)
  })

  it('첫 제목이 아직 아래에 있으면 첫 섹션', () => {
    expect(sectionAt([300, 700, 900, 1200], line, false)).toBe(0)
  })

  it('스크롤 끝이면 마지막 섹션', () => {
    expect(sectionAt([-600, -300, 120, 400], line, true)).toBe(3)
  })

  it('섹션이 없으면 0', () => {
    expect(sectionAt([], line, false)).toBe(0)
  })
})

describe('scrollTargetFor', () => {
  it('제목을 기준선에 맞춘다', () => {
    expect(scrollTargetFor(1000, 80, 2000)).toBe(920)
  })

  it('스크롤 범위 밖은 자른다', () => {
    expect(scrollTargetFor(1000, 80, 700)).toBe(700)
    expect(scrollTargetFor(40, 80, 700)).toBe(0)
  })
})
