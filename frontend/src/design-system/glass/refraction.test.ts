import { describe, expect, it } from 'vitest'
import { displacementMap } from './refraction'

const W = 120
const H = 60

function at(data: Uint8ClampedArray, x: number, y: number) {
  const i = (y * W + x) * 4
  return { r: data[i] ?? -1, g: data[i + 1] ?? -1 }
}

describe('displacementMap', () => {
  const map = displacementMap(W, H, 30, 16)

  it('베젤 안쪽(가운데)은 제자리(128)', () => {
    expect(at(map, 60, 30)).toEqual({ r: 128, g: 128 })
  })

  it('가장자리는 안쪽을 끌어온다 — 왼쪽 변은 +x, 오른쪽 변은 -x', () => {
    // 직선 변: 모서리 반지름(30) 밖의 위 · 아래 변으로 확인
    expect(at(map, 60, 0).g).toBeGreaterThan(200)
    expect(at(map, 60, H - 1).g).toBeLessThan(56)
    expect(at(map, 60, 0).r).toBe(128)
  })

  it('알약 모양 양끝(원호)은 바깥 방향 반대로 끌어온다', () => {
    expect(at(map, 0, 30).r).toBeGreaterThan(200)
    expect(at(map, W - 1, 30).r).toBeLessThan(56)
  })

  it('가장자리에서 멀어질수록 약해진다', () => {
    const edge = at(map, 60, 0).g - 128
    const mid = at(map, 60, 8).g - 128
    expect(edge).toBeGreaterThan(mid)
    expect(mid).toBeGreaterThan(0)
    expect(at(map, 60, 17).g).toBe(128)
  })
})
