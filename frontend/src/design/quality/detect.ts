export type QualityPref = 'auto' | 'liquid' | 'standard' | 'lite'

/**
 * 품질 모드 자동 감지 — DESIGN_SYSTEM §8, D-001 #8 (GPT 제안 B′ · 합의 확인 대기).
 * auto는 standard 또는 lite만 고른다. liquid는 사용자가 직접 켠다 —
 * 코어 수 · 메모리는 GPU 합성 비용을 보여 주지 못하기 때문이다 (12스레드 · Iris Xe 노트북도 통과한다).
 * index.html 부트 스크립트와 규칙이 같아야 한다 (바꾸면 둘 다 고친다).
 */
export type Quality = Exclude<QualityPref, 'auto'>

export interface QualitySignals {
  reducedTransparency: boolean
  reducedMotion: boolean
  /** Chromium 전용 (GB, 최대 8) */
  deviceMemory?: number
  hardwareConcurrency?: number
}

/** best: 제약이 없을 때 auto가 고르는 값 — 제품 앱은 standard, 수면 사이트는 liquid (ADR-019) */
export function detectAutoQuality(s: QualitySignals, best: Quality = 'standard'): Quality {
  if (s.reducedTransparency) return 'lite'
  if (
    (s.deviceMemory && s.deviceMemory <= 4) ||
    (s.hardwareConcurrency && s.hardwareConcurrency <= 4)
  ) {
    return 'lite'
  }
  return best
}

export function resolveQuality(
  pref: QualityPref,
  signals: QualitySignals,
  best: Quality = 'standard',
): Quality {
  return pref === 'auto' ? detectAutoQuality(signals, best) : pref
}

interface NavigatorHints {
  deviceMemory?: number
  userAgentData?: { mobile: boolean; brands: { brand: string }[] }
}

export const REDUCED_TRANSPARENCY = '(prefers-reduced-transparency: reduce)'
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function matches(query: string): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(query).matches
}

/** Chromium 데스크톱 — 가장자리 굴절(backdrop-filter url())의 조건 */
export function isChromiumDesktop(): boolean {
  const uad = (navigator as Navigator & NavigatorHints).userAgentData
  return !!uad && !uad.mobile && uad.brands.some((b) => b.brand === 'Chromium')
}

export function readQualitySignals(): QualitySignals {
  const nav = navigator as Navigator & NavigatorHints
  return {
    reducedTransparency: matches(REDUCED_TRANSPARENCY),
    reducedMotion: matches(REDUCED_MOTION),
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
  }
}
