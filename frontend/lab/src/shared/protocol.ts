/**
 * 나란히 비교 도구(compare.html) ↔ 디자인 실험 사이트(index.html, iframe) 사이의 약속.
 * 콘솔이 상태(후보 · 라이트/다크 · 품질)를 보내고, 사이트는 경로가 바뀌면 알린다.
 * 같은 출처의 iframe이라 postMessage의 origin을 자기 출처로 고정한다.
 */
export type Scheme = 'light' | 'dark'
export type QualityMode = 'liquid' | 'standard' | 'lite'

export interface SiteState {
  theme: string
  scheme: Scheme
  quality: QualityMode
}

/**
 * 디자인 조정 — 어느 후보 위에서든 값만 바꿔 보는 손잡이 (저장되지 않음).
 * 기본 화면이 쓰는 CSS 변수에 그대로 들어간다: null = 후보 값 그대로.
 */
export interface Tweaks {
  /** 사진 모서리 (px) → --k-radius-photo */
  radius: number | null
  /** 구역 사이 간격 (px) → --k-gap */
  gap: number | null
  /** 본문 최대 폭 (px) → --k-max */
  max: number | null
  /** 사진 비율 'w / h' → --k-photo-ratio */
  ratio: string | null
}

export const NO_TWEAKS: Tweaks = { radius: null, gap: null, max: null, ratio: null }
export const RATIOS = ['1 / 1', '4 / 5', '3 / 4', '2 / 3'] as const

/** 후보가 원래 쓰는 값 (조정 손잡이를 이 값에서 출발시키려고 사이트가 재서 알려 준다) */
export interface Measured {
  radius: number
  gap: number
  max: number
  ratio: string
}

export type LabMessage =
  | { type: 'lab:state'; state: SiteState }
  | { type: 'lab:tweak'; tweaks: Tweaks }
  | { type: 'lab:navigate'; path: string }
  | { type: 'lab:route'; frame: string; path: string }
  | { type: 'lab:measure'; frame: string; theme: string; values: Measured }

const SCHEMES: readonly Scheme[] = ['light', 'dark']
const QUALITIES: readonly QualityMode[] = ['liquid', 'standard', 'lite']

export function isScheme(value: string | null): value is Scheme {
  return value !== null && (SCHEMES as readonly string[]).includes(value)
}

export function isQuality(value: string | null): value is QualityMode {
  return value !== null && (QUALITIES as readonly string[]).includes(value)
}

/** 쿼리 문자열에서 사이트 상태를 읽는다. 모르는 후보 id는 첫 후보로 돌린다. */
export function readState(search: string, ids: readonly string[], keys = { theme: 'theme' }): SiteState {
  const q = new URLSearchParams(search)
  const theme = q.get(keys.theme)
  const scheme = q.get('scheme')
  const quality = q.get('q')
  return {
    theme: theme !== null && ids.includes(theme) ? theme : (ids[0] ?? 'base'),
    scheme: isScheme(scheme) ? scheme : 'light',
    quality: isQuality(quality) ? quality : 'liquid',
  }
}

export function siteUrl(state: SiteState, frame: string, path: string): string {
  const q = new URLSearchParams({ theme: state.theme, scheme: state.scheme, q: state.quality, frame })
  return `index.html?${q.toString()}#${normalizePath(path)}`
}

export function normalizePath(path: string | null | undefined): string {
  if (!path || !path.startsWith('/')) return '/'
  return path
}

export function isLabMessage(data: unknown): data is LabMessage {
  if (typeof data !== 'object' || data === null) return false
  const type = (data as { type?: unknown }).type
  return (
    type === 'lab:state' || type === 'lab:tweak' || type === 'lab:navigate' || type === 'lab:route' || type === 'lab:measure'
  )
}

/** 비율 문자열 정리 — '4/5' · '4 / 5' 모두 '4 / 5'로, 알 수 없으면 기본 4 / 5 */
export function normalizeRatio(raw: string): string {
  const m = /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/.exec(raw)
  return m ? `${m[1]} / ${m[2]}` : '4 / 5'
}

/** 다음 · 이전 후보 (끝에서 처음으로 돈다) */
export function cycle(ids: readonly string[], current: string, step: 1 | -1): string {
  if (ids.length === 0) return current
  const index = Math.max(0, ids.indexOf(current))
  return ids[(index + step + ids.length) % ids.length] ?? current
}

/** 조정 값 → CSS 변수 (null은 빼서 후보 값이 그대로 쓰이게) */
export function tweakVars(t: Tweaks): [string, string][] {
  const vars: [string, string][] = []
  if (t.radius !== null) vars.push(['--k-radius-photo', `${t.radius}px`])
  if (t.gap !== null) vars.push(['--k-gap', `${t.gap}px`])
  if (t.max !== null) vars.push(['--k-max', `${t.max}px`])
  if (t.ratio !== null) vars.push(['--k-photo-ratio', t.ratio])
  return vars
}

/** 후보 CSS에 그대로 붙여 넣을 조각 */
export function tweakCss(theme: string, t: Tweaks): string {
  const vars = tweakVars(t)
  if (vars.length === 0) return '/* 바꾼 값이 없습니다 — 손잡이를 움직여 보세요 */'
  return [`:root[data-lab-theme='${theme}'] {`, ...vars.map(([k, v]) => `  ${k}: ${v};`), '}'].join('\n')
}

/** 주소 쿼리 ↔ 조정 값 (공유용) */
export function readTweaks(search: string): Tweaks {
  const q = new URLSearchParams(search)
  const num = (key: string, min: number, max: number) => {
    const raw = q.get(key)
    if (raw === null || raw === '') return null
    const v = Number(raw)
    return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : null
  }
  const ratio = q.get('tp')
  return {
    radius: num('tr', 0, 40),
    gap: num('tg', 16, 200),
    max: num('tm', 640, 1600),
    ratio: ratio !== null && (RATIOS as readonly string[]).includes(ratio) ? ratio : null,
  }
}

/** 저장된 값(모양을 믿을 수 없음)을 주소 규칙과 같은 범위로 다듬는다 */
export function sanitizeTweaks(value: unknown): Tweaks {
  if (typeof value !== 'object' || value === null) return NO_TWEAKS
  const v = value as Record<string, unknown>
  const q = new URLSearchParams()
  const put = (key: string, raw: unknown) => {
    if (typeof raw === 'number' || typeof raw === 'string') q.set(key, String(raw))
  }
  put('tr', v.radius)
  put('tg', v.gap)
  put('tm', v.max)
  put('tp', v.ratio)
  return readTweaks(`?${q.toString()}`)
}

export function writeTweaks(q: URLSearchParams, t: Tweaks) {
  if (t.radius !== null) q.set('tr', String(t.radius))
  if (t.gap !== null) q.set('tg', String(t.gap))
  if (t.max !== null) q.set('tm', String(t.max))
  if (t.ratio !== null) q.set('tp', t.ratio)
}
