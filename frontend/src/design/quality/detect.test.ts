import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cpuTier, detectAutoQuality, parsePref, resolveQuality, SLOW_BENCHMARK_MS } from './detect.ts'

const fast = { reducedTransparency: false, reducedMotion: false, hardwareConcurrency: 12, deviceMemory: 8, benchmarkMs: 3 }

describe('cpuTier', () => {
  it('코어 · 메모리가 넉넉하고 측정이 빠르면 high', () => {
    assert.equal(cpuTier(fast), 'high')
  })
  it('코어 4개 이하 · 메모리 4GB 이하 · 느린 측정은 low', () => {
    assert.equal(cpuTier({ ...fast, hardwareConcurrency: 4 }), 'low')
    assert.equal(cpuTier({ ...fast, deviceMemory: 4 }), 'low')
    assert.equal(cpuTier({ ...fast, benchmarkMs: SLOW_BENCHMARK_MS + 1 }), 'low')
  })
  it('정보가 없으면(사파리 · 파이어폭스) 측정만 본다', () => {
    assert.equal(cpuTier({ reducedTransparency: false, reducedMotion: false, benchmarkMs: 4 }), 'high')
  })
})

describe('detectAutoQuality · resolveQuality', () => {
  it('저사양 · 투명도 줄이기는 라이트, 그 밖은 글래스', () => {
    assert.equal(detectAutoQuality(fast), 'liquid')
    assert.equal(detectAutoQuality({ ...fast, hardwareConcurrency: 2 }), 'lite')
    assert.equal(detectAutoQuality({ ...fast, reducedTransparency: true }), 'lite')
  })
  it('사용자가 고른 값은 성능과 상관없이 그대로 쓴다', () => {
    assert.equal(resolveQuality('liquid', { ...fast, hardwareConcurrency: 2 }), 'liquid')
    assert.equal(resolveQuality('lite', fast), 'lite')
  })
})

describe('parsePref', () => {
  it('없어진 틴트(standard) · 알 수 없는 값은 auto', () => {
    assert.equal(parsePref('standard'), 'auto')
    assert.equal(parsePref(null), 'auto')
    assert.equal(parsePref('lite'), 'lite')
  })
})
