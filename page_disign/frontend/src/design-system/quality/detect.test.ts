import { describe, expect, it } from 'vitest'
import { detectAutoQuality, resolveQuality, type QualitySignals } from './detect'

const desktop: QualitySignals = {
  reducedTransparency: false,
  reducedMotion: false,
  deviceMemory: 8,
  hardwareConcurrency: 12,
}

describe('detectAutoQuality (D-001 #8 B′)', () => {
  it('충분한 사양이어도 auto는 standard — liquid는 사용자가 켠다', () => {
    expect(detectAutoQuality(desktop)).toBe('standard')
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
    expect(detectAutoQuality({ ...desktop, deviceMemory: undefined })).toBe('standard')
  })

  it('동작 줄이기 → standard', () => {
    expect(detectAutoQuality({ ...desktop, reducedMotion: true })).toBe('standard')
  })

  it('사용자가 고른 값은 감지보다 우선', () => {
    expect(resolveQuality('liquid', desktop)).toBe('liquid')
    expect(resolveQuality('lite', desktop)).toBe('lite')
    expect(resolveQuality('auto', desktop)).toBe('standard')
  })
})

describe('autoBest (ADR-019 수면 사이트)', () => {
  const free: QualitySignals = { reducedTransparency: false, reducedMotion: false, deviceMemory: 8, hardwareConcurrency: 12 }
  it('제약이 없으면 best를 고른다', () => {
    expect(resolveQuality('auto', free, 'liquid')).toBe('liquid')
  })
  it('투명도 줄이기 · 저사양이면 best와 상관없이 lite', () => {
    expect(resolveQuality('auto', { ...free, reducedTransparency: true }, 'liquid')).toBe('lite')
    expect(resolveQuality('auto', { ...free, hardwareConcurrency: 4 }, 'liquid')).toBe('lite')
  })
  it('직접 고른 값은 그대로', () => {
    expect(resolveQuality('standard', free, 'liquid')).toBe('standard')
  })
})
