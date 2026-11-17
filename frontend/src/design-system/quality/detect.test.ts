import { describe, expect, it } from 'vitest'
import { detectAutoQuality, resolveQuality, type QualitySignals } from './detect'

const desktop: QualitySignals = {
  reducedTransparency: false,
  reducedMotion: false,
  deviceMemory: 8,
  hardwareConcurrency: 12,
  chromiumDesktop: true,
}

describe('detectAutoQuality (D-001 #8 잠정안 A)', () => {
  it('Chromium 데스크톱 · 충분한 사양 → liquid', () => {
    expect(detectAutoQuality(desktop)).toBe('liquid')
  })

  it('투명도 줄이기가 가장 먼저 → lite', () => {
    expect(detectAutoQuality({ ...desktop, reducedTransparency: true, reducedMotion: true })).toBe(
      'lite',
    )
  })

  it('메모리 4GB 이하 또는 코어 4개 이하 → lite', () => {
    expect(detectAutoQuality({ ...desktop, deviceMemory: 4 })).toBe('lite')
    expect(detectAutoQuality({ ...desktop, hardwareConcurrency: 4 })).toBe('lite')
  })

  it('사양 정보가 없으면 사양 규칙은 건너뛴다 (사파리 · 파이어폭스)', () => {
    expect(detectAutoQuality({ ...desktop, deviceMemory: undefined, chromiumDesktop: false })).toBe(
      'standard',
    )
  })

  it('동작 줄이기 → standard', () => {
    expect(detectAutoQuality({ ...desktop, reducedMotion: true })).toBe('standard')
  })

  it('사용자가 고른 값은 감지보다 우선', () => {
    expect(resolveQuality('lite', desktop)).toBe('lite')
    expect(resolveQuality('auto', desktop)).toBe('liquid')
  })
})
