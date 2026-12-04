/**
 * 화면 품질 — 글래스(liquid) · 라이트(lite) 두 가지 (1-Pager 017).
 * auto는 기기 성능 등급으로 고른다: 저사양 → 라이트, 그 밖 → 글래스. 사용자가 직접 고르면 그 값을 쓴다.
 */
export type QualityPref = 'auto' | 'liquid' | 'lite'
export type Quality = Exclude<QualityPref, 'auto'>
export type CpuTier = 'low' | 'high'

export interface QualitySignals {
  reducedTransparency: boolean
  reducedMotion: boolean
  /** Chromium 전용 (GB, 최대 8) */
  deviceMemory?: number
  hardwareConcurrency?: number
  /** 짧은 연산 측정(ms, 작을수록 빠름). 없으면 코어 · 메모리만 본다 */
  benchmarkMs?: number
}

/**
 * 측정 한 번이 이 시간을 넘으면 저사양으로 본다. 데스크톱 · 최근 휴대폰은 3~15ms(창이 가려져 있거나 바쁘면 더 걸린다),
 * 저가 휴대폰 · 오래된 노트북은 30ms를 넘는다. 코어 · 메모리 신호가 없는 브라우저(사파리 · 파이어폭스)를 위한 기준이다.
 */
export const SLOW_BENCHMARK_MS = 30

/** CPU 성능 등급: 코어 4개 이하 · 메모리 4GB 이하 · 측정이 느리면 low */
export function cpuTier(s: QualitySignals): CpuTier {
  if (s.hardwareConcurrency !== undefined && s.hardwareConcurrency <= 4) return 'low'
  if (s.deviceMemory !== undefined && s.deviceMemory <= 4) return 'low'
  if (s.benchmarkMs !== undefined && s.benchmarkMs > SLOW_BENCHMARK_MS) return 'low'
  return 'high'
}

export function detectAutoQuality(s: QualitySignals): Quality {
  if (s.reducedTransparency) return 'lite'
  return cpuTier(s) === 'low' ? 'lite' : 'liquid'
}

export function resolveQuality(pref: QualityPref, signals: QualitySignals): Quality {
  return pref === 'auto' ? detectAutoQuality(signals) : pref
}

/** 저장값 읽기: 예전 'standard'(틴트)는 없어진 값이라 auto로 돌린다 */
export function parsePref(saved: string | null): QualityPref {
  return saved === 'liquid' || saved === 'lite' ? saved : 'auto'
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

const BENCH_KEY = 'kt.cpu-bench.v2'

/** 한 번 데운 뒤 정해진 양의 계산을 3번 돌려 가운데 값(ms)을 쓴다. 한 세션에 한 번만 재고 기억한다 */
export function measureBenchmark(now: () => number = () => performance.now()): number {
  try {
    const saved = sessionStorage.getItem(BENCH_KEY)
    if (saved) return Number(saved)
  } catch {
    /* 저장소를 못 쓰면 매번 잰다 */
  }
  const runs = [0, 1, 2, 3].map(() => {
    const start = now()
    let x = 0
    for (let i = 0; i < 300_000; i++) x += Math.sqrt(i) * Math.sin(i)
    const elapsed = now() - start
    return Number.isNaN(x) ? Infinity : elapsed
  })
  const median = runs.slice(1).sort((a, b) => a - b)[1] ?? 0
  try {
    sessionStorage.setItem(BENCH_KEY, String(Math.round(median * 10) / 10))
  } catch {
    /* 무시 */
  }
  return median
}

export function readQualitySignals(): QualitySignals {
  const nav = navigator as Navigator & NavigatorHints
  return {
    reducedTransparency: matches(REDUCED_TRANSPARENCY),
    reducedMotion: matches(REDUCED_MOTION),
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    benchmarkMs: measureBenchmark(),
  }
}
