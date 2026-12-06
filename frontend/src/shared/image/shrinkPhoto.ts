import {
  encodedAs,
  fitSize,
  MAX_SCALE_ROUNDS,
  needsShrink,
  QUALITY_STEPS,
  renamed,
  SCALE_STEP,
  type Size,
  TARGET_BYTES,
} from './shrinkPlan'

/** WebP를 먼저, 인코딩하지 못하는 브라우저(오래된 사파리)는 JPEG */
const FORMATS = ['image/webp', 'image/jpeg'] as const

/**
 * 1MB를 넘는 사진을 긴 변 1600px · 1MB 이하로 다시 만든다(1-Pager 020 §5).
 * 실패하면 원본을 그대로 돌려준다 — 최종 판단은 서버 검사(5MB · 형식)가 한다.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  if (!needsShrink(file.size)) return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    try {
      const blob = await encodeUnderTarget(bitmap, fitSize(bitmap))
      if (!blob || blob.size >= file.size) return file
      return new File([blob], renamed(file.name, blob.type), { type: blob.type, lastModified: Date.now() })
    } finally {
      bitmap.close()
    }
  } catch {
    return file
  }
}

/** 품질 → 크기 순으로 낮춰 가며 1MB 이하가 되는 첫 결과. 끝까지 크면 가장 작은 결과 */
async function encodeUnderTarget(bitmap: ImageBitmap, start: Size): Promise<Blob | null> {
  let size = start
  let smallest: Blob | null = null
  for (let round = 0; round <= MAX_SCALE_ROUNDS; round++) {
    const canvas = draw(bitmap, size)
    for (const quality of QUALITY_STEPS) {
      const blob = await encode(canvas, quality)
      if (!blob) return smallest
      if (!smallest || blob.size < smallest.size) smallest = blob
      if (blob.size <= TARGET_BYTES) return blob
    }
    size = { width: Math.round(size.width * SCALE_STEP), height: Math.round(size.height * SCALE_STEP) }
  }
  return smallest
}

function draw(bitmap: ImageBitmap, size: Size): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas 2d unavailable')
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, size.width, size.height)
  return canvas
}

/** 지원하는 첫 형식으로 인코딩한다. 브라우저가 요청과 다른 형식(PNG)을 주면 다음 후보로 */
async function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  for (const format of FORMATS) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, quality))
    if (blob && encodedAs(format, blob.type)) return blob
  }
  return null
}
