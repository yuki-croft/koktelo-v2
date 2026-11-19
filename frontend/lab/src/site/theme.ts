import { createContext, useContext, type ComponentType, type ReactNode } from 'react'

/** 사이트 화면 이름 — 후보는 이 중 어떤 화면이든 자기 구조로 통째로 바꿀 수 있다 */
export type ScreenKey =
  | 'home'
  | 'cocktails'
  | 'detail'
  | 'recommend'
  | 'community'
  | 'post'
  | 'write'
  | 'me'
  | 'login'
  /** 디자인 실험 페이지 (디자인 고르기 · 보기 · 값 조정 · 평가 · 지침) */
  | 'design'

export type Author = 'base' | 'claude' | 'gpt'

/**
 * 후보 하나 = 사이트 전체의 구조 + 테마 + 요소 디자인.
 *   - Shell: 내비 위치 · 머리 · 바닥 · 본문 폭 등 사이트 골격 (필수)
 *   - screens: 화면 구조를 통째로 바꾸고 싶은 화면만 (없으면 기본 화면을 쓰고 CSS로만 바꾼다)
 *   - CSS: `:root[data-lab-theme='<id>']` 아래에만 쓴다 (다른 후보에 새지 않게)
 * 설명 항목은 D-011 M-6 절차(원리 / 구조 / 글래스 / 덜어낸 것 / 실패 조건)를 따른다.
 */
export interface LabTheme {
  id: string
  name: string
  author: Author
  /** 출처 원리 — 작가 · 운동 · 디자인 원리 한 줄 */
  origin: string
  /** 사이트 구조가 기준선과 어떻게 다른가 */
  structure: string
  /** 리퀴드 글래스를 어디에 쓰나 (뺐다면 이유) */
  glass: string
  removed: string
  risk: string
  Shell: ComponentType<{ children: ReactNode }>
  screens?: Partial<Record<ScreenKey, ComponentType>>
}

export const LabThemeContext = createContext<LabTheme | null>(null)

export function useLabTheme(): LabTheme {
  const theme = useContext(LabThemeContext)
  if (!theme) throw new Error('useLabTheme는 시험 사이트 안에서만 쓸 수 있습니다')
  return theme
}
