import { createContext, useContext } from 'react'
import { layoutParam, readLayoutParam, sanitizeLayout, type SiteLayout } from './layout'
import {
  NO_TWEAKS,
  isQuality,
  isScheme,
  readState,
  readTweaks,
  sanitizeTweaks,
  writeTweaks,
  type SiteState,
  type Tweaks,
} from '../shared/protocol'

/**
 * 사이트의 디자인 상태 — 어느 후보(디자인 패턴)로 · 라이트/다크 · 품질 · 조정 값.
 * 사이트 안의 "디자인" 페이지에서 바꾸면 모든 페이지에 적용되고, 이 브라우저에 남는다.
 * 우선순위: 주소 쿼리(공유 링크) > 저장값 > 기본값.
 */
export interface DesignState extends SiteState {
  tweaks: Tweaks
  /** 구조 바꿔 보기 — 후보 구조 위에 잠깐 덮어쓴 페이지 구조 (비면 후보 구조 그대로) */
  layout: Partial<SiteLayout>
}

export const DESIGN_KEY = 'koktelo-lab-design-v1'

export function loadDesign(search: string, ids: readonly string[], stored: string | null): DesignState {
  let saved: Partial<DesignState> = {}
  if (stored) {
    try {
      const raw: unknown = JSON.parse(stored)
      if (typeof raw === 'object' && raw !== null) {
        const r = raw as Record<string, unknown>
        saved = {
          theme: typeof r.theme === 'string' && ids.includes(r.theme) ? r.theme : undefined,
          scheme: typeof r.scheme === 'string' && isScheme(r.scheme) ? r.scheme : undefined,
          quality: typeof r.quality === 'string' && isQuality(r.quality) ? r.quality : undefined,
          tweaks: sanitizeTweaks(r.tweaks),
          layout: sanitizeLayout(r.layout),
        }
      }
    } catch {
      saved = {}
    }
  }
  const q = new URLSearchParams(search)
  const fromUrl = readState(search, ids)
  const urlTweaks = readTweaks(search)
  const anyTweakInUrl = ['tr', 'tg', 'tm', 'tp'].some((k) => q.has(k))
  return {
    theme: q.has('theme') && ids.includes(q.get('theme') ?? '') ? fromUrl.theme : (saved.theme ?? fromUrl.theme),
    scheme: q.has('scheme') ? fromUrl.scheme : (saved.scheme ?? fromUrl.scheme),
    quality: q.has('q') ? fromUrl.quality : (saved.quality ?? fromUrl.quality),
    tweaks: anyTweakInUrl ? urlTweaks : (saved.tweaks ?? NO_TWEAKS),
    layout: q.has('ly') ? readLayoutParam(q.get('ly')) : (saved.layout ?? {}),
  }
}

/** 공유 링크용 쿼리 (해시 경로는 따로 붙인다) */
export function designSearch(state: DesignState): string {
  const q = new URLSearchParams({ theme: state.theme, scheme: state.scheme, q: state.quality })
  writeTweaks(q, state.tweaks)
  const ly = layoutParam(state.layout)
  if (ly) q.set('ly', ly)
  return `?${q.toString()}`
}

export interface DesignControl {
  state: DesignState
  /** 바꾸면 사이트 전체가 한 번에 넘어간다 (지원 브라우저 · 동작 줄이기 아닐 때 View Transition) */
  change: (patch: Partial<DesignState>) => void
  /** 비교 도구의 칸 안에서 열렸는가 (그때는 도구가 상태를 정하고 저장하지 않는다) */
  inFrame: boolean
}

export const DesignContext = createContext<DesignControl | null>(null)

export function useDesign(): DesignControl {
  const control = useContext(DesignContext)
  if (!control) throw new Error('useDesign은 시험 사이트 안에서만 쓸 수 있습니다')
  return control
}
