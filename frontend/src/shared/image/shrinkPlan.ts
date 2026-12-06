/**
 * 올리기 전 사진 줄이기 규칙(1-Pager 020 §5). DOM이 필요 없는 계산만 둔다(node --test로 검사).
 * 실제 그리기 · 인코딩은 shrinkPhoto.ts가 한다.
 */

/** 이 크기 이하 원본은 그대로 올린다 */
export const TARGET_BYTES = 1024 * 1024
/** 긴 변 최대 픽셀 */
export const MAX_EDGE = 1600
/** 고를 수 있는 원본 최대 크기(줄인 뒤 서버 한도 5MB를 맞춘다) */
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024
/** 품질을 이 순서로 낮춰 본다 */
export const QUALITY_STEPS = [0.85, 0.75, 0.65, 0.55] as const
/** 가장 낮은 품질로도 크면 크기를 이만큼 더 줄여 다시 시도한다 */
export const SCALE_STEP = 0.8
/** 다시 줄이는 최대 횟수 */
export const MAX_SCALE_ROUNDS = 3

export type Size = { width: number; height: number }

/** 긴 변이 maxEdge를 넘지 않게 비율을 지켜 줄인 크기(키우지는 않는다) */
export function fitSize(source: Size, maxEdge: number = MAX_EDGE): Size {
  const longest = Math.max(source.width, source.height)
  if (longest <= maxEdge || longest === 0) return { width: source.width, height: source.height }
  const ratio = maxEdge / longest
  return {
    width: Math.max(1, Math.round(source.width * ratio)),
    height: Math.max(1, Math.round(source.height * ratio)),
  }
}

/** 줄일 필요가 있는지: 1MB를 넘는 파일만 줄인다 */
export function needsShrink(bytes: number): boolean {
  return bytes > TARGET_BYTES
}

/** 브라우저가 돌려준 결과 형식이 요청과 다르면(인코딩 미지원) 다음 후보로 넘어간다 */
export function encodedAs(requested: string, actual: string): boolean {
  return requested === actual
}

/** 확장자를 결과 형식에 맞춘 파일 이름 */
export function renamed(name: string, mimeType: string): string {
  const extension = mimeType === 'image/webp' ? 'webp' : 'jpg'
  const base = name.replace(/\.[^./\\]+$/, '') || 'photo'
  return `${base}.${extension}`
}
