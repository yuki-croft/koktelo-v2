import { isChromiumDesktop } from '../quality/detect'

/**
 * 가장자리 굴절 — D-004 잠정 (liquid + Chromium 데스크톱 전용).
 * 둥근 사각형의 거리장(SDF)으로 변위 맵을 만들고, SVG feDisplacementMap이 backdrop을 휘게 한다.
 * 볼록 렌즈처럼 가장자리일수록 **안쪽** 픽셀을 끌어온다 — 바깥을 표본으로 쓰면 요소 밖은 투명이라 테두리가 검게 뜬다.
 */
export interface Lens {
  /** 굴절이 일어나는 가장자리 폭 (px). 0이면 굴절 없음 */
  bezel: number
  /** feDisplacementMap scale — 가장자리에서 최대 scale/2 px만큼 안쪽을 표본으로 쓴다 */
  scale: number
}

/** 움직이는 맑은 렌즈(GlassLens)의 광학 — 정착 상태 강도. 움직이는 동안은 GlassNav가 속도만큼 키운다 */
export const LENS_OPTICS: Lens = { bezel: 16, scale: 14 }

/**
 * 변위 맵 RGBA. R = x, G = y, 128 = 제자리.
 * 강도는 가장자리 1 → 베젤 안쪽 끝 0, 제곱으로 줄어든다 (테두리에서 급하게 휘고 안쪽은 맑게).
 */
export function displacementMap(
  width: number,
  height: number,
  radius: number,
  bezel: number,
): Uint8ClampedArray<ArrayBuffer> {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const r = Math.max(0, Math.min(radius, w / 2, h / 2))
  const b = Math.max(1, Math.min(bezel, w / 2, h / 2))
  const cx = w / 2
  const cy = h / 2
  const hx = cx - r
  const hy = cy - r
  const data = new Uint8ClampedArray(w * h * 4)

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const px = x + 0.5 - cx
      const py = y + 0.5 - cy
      const qx = Math.abs(px) - hx
      const qy = Math.abs(py) - hy
      const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
      const depth = r - outside - Math.min(Math.max(qx, qy), 0) // 가장자리까지 안쪽 거리
      const t = Math.min(Math.max(1 - depth / b, 0), 1)
      const strength = t * t

      // 바깥 방향 법선: 모서리 원호면 원 중심에서, 직선 변이면 가까운 변 쪽
      let nx = 0
      let ny = 0
      if (qx > 0 && qy > 0) {
        nx = qx / outside
        ny = qy / outside
      } else if (qx > qy) {
        nx = 1
      } else {
        ny = 1
      }
      nx *= Math.sign(px)
      ny *= Math.sign(py)

      const i = (y * w + x) * 4
      data[i] = 128 - nx * strength * 127
      data[i + 1] = 128 - ny * strength * 127
      data[i + 2] = 128
      data[i + 3] = 255
    }
  }
  return data
}

export function displacementMapUrl(
  width: number,
  height: number,
  radius: number,
  bezel: number,
): string {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.putImageData(new ImageData(displacementMap(w, h, radius, bezel), w, h), 0, 0)
  return canvas.toDataURL()
}

/**
 * backdrop-filter에 SVG 필터 참조(url(#id))를 쓸 수 있는 곳은 Chromium뿐이다.
 * 다른 엔진에서 url()이 섞이면 선언 전체가 무효가 되어 블러까지 사라지므로 반드시 막는다.
 */
let refractable: boolean | undefined
export function canRefract(): boolean {
  refractable ??= isChromiumDesktop()
  return refractable
}
