import type { QualityPref } from '../../shared/api'

/**
 * 품질 모드 자동 감지 — DESIGN_SYSTEM §8, D-001 #8 잠정안 A.
 * index.html 부트 스크립트와 규칙이 같아야 한다 (바꾸면 둘 다 고친다).
 */
export type Quality = Exclude<QualityPref, 'auto'>

export interface QualitySignals {
  reducedTransparency: boolean
  reducedMotion: boolean
  /** Chromium 전용 (GB, 최대 8) */
  deviceMemory?: number
  hardwareConcurrency?: number
  chromiumDesktop: boolean
}

export function detectAutoQuality(s: QualitySignals): Quality {
  if (s.reducedTransparency) return 'lite'
  if (
    (s.deviceMemory && s.deviceMemory <= 4) ||
    (s.hardwareConcurrency && s.hardwareConcurrency <= 4)
  ) {
    return 'lite'
  }
  if (s.reducedMotion) return 'standard'
  if (s.chromiumDesktop) return 'liquid'
  return 'standard'
}

export function resolveQuality(pref: QualityPref, signals: QualitySignals): Quality {
  return pref === 'auto' ? detectAutoQuality(signals) : pref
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

export function readQualitySignals(): QualitySignals {
  const nav = navigator as Navigator & NavigatorHints
  const uad = nav.userAgentData
  return {
    reducedTransparency: matches(REDUCED_TRANSPARENCY),
    reducedMotion: matches(REDUCED_MOTION),
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    chromiumDesktop: !!uad && !uad.mobile && uad.brands.some((b) => b.brand === 'Chromium'),
  }
}
