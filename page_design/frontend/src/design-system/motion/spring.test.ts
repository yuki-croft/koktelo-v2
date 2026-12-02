import { describe, expect, it } from 'vitest'
import { sampleAt, springEasing, springSamples, SPRINGS } from './spring'

const peak = (values: number[]) => Math.max(...values)

describe('springSamples', () => {
  it('0에서 시작해 1에서 멈춘다', () => {
    for (const spring of Object.values(SPRINGS)) {
      const { values, velocities } = springSamples(spring)
      expect(values[0]).toBeCloseTo(0, 6)
      expect(values.at(-1)).toBe(1)
      expect(velocities.at(-1)).toBe(0)
    }
  })

  it('감쇠비대로 튕긴다 — Expressive fast는 약 9.5%, Standard는 거의 0', () => {
    // 이론 오버슈트 = exp(-ζπ/√(1-ζ²))
    expect(peak(springSamples(SPRINGS.expressiveFastSpatial).values)).toBeCloseTo(1.095, 2)
    expect(peak(springSamples(SPRINGS.expressiveDefaultSpatial).values)).toBeCloseTo(1.015, 2)
    expect(peak(springSamples(SPRINGS.standardDefaultSpatial).values)).toBeLessThan(1.003)
  })

  it('임계 감쇠(효과)는 1을 넘지 않고 계속 늘어난다', () => {
    const { values } = springSamples(SPRINGS.defaultEffects)
    expect(peak(values)).toBeLessThanOrEqual(1)
    values.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(values[i] ?? 0))
  })

  it('처음 속도를 이어받는다 — 이미 움직이던 렌즈가 방향을 바꿀 때', () => {
    const still = springSamples(SPRINGS.expressiveFastSpatial)
    const moving = springSamples(SPRINGS.expressiveFastSpatial, { velocity: 8 })
    expect(moving.velocities[0]).toBeCloseTo(8, 6)
    expect(sampleAt(moving, 50).value).toBeGreaterThan(sampleAt(still, 50).value)
  })

  it('강할수록 빨리 정착한다', () => {
    const { standardFastSpatial, standardDefaultSpatial, standardSlowSpatial } = SPRINGS
    const fast = springSamples(standardFastSpatial).duration
    const normal = springSamples(standardDefaultSpatial).duration
    const slow = springSamples(standardSlowSpatial).duration
    expect(fast).toBeLessThan(normal)
    expect(normal).toBeLessThan(slow)
    expect(slow).toBeLessThan(1000)
  })
})

describe('springEasing', () => {
  it('CSS linear() 이징과 정착 시간', () => {
    const { easing, duration } = springEasing(SPRINGS.expressiveFastSpatial)
    expect(easing).toMatch(/^linear\(0, [\d., ]+, 1\)$/)
    expect(duration).toBeGreaterThan(200)
    expect(duration).toBeLessThan(800)
  })
})

describe('sampleAt', () => {
  it('표본 사이를 보간하고 범위를 벗어나면 끝값', () => {
    const s = springSamples(SPRINGS.standardDefaultSpatial)
    expect(sampleAt(s, -10).value).toBeCloseTo(0, 6)
    expect(sampleAt(s, s.duration + 100).value).toBe(1)
    const mid = sampleAt(s, s.step * 1.5).value
    expect(mid).toBeGreaterThan(s.values[1] ?? 0)
    expect(mid).toBeLessThan(s.values[2] ?? 1)
  })
})
