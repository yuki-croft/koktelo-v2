// 수면 디자인의 둥근 렌즈와 동일한 가장자리 변위 맵. 중심은 재표본화하지 않는다.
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
