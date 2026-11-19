import { createContext, useContext } from 'react'

/**
 * 뒤 사진 — 홈 · 상세는 화면 전체가 지금 고른 칵테일 사진이고, 유리 위젯이 그 위에 떠서 그 색을 빌린다(R-001 P2).
 * 홈의 스마트 스택을 넘기거나 상세에 들어오면 이 값이 바뀌고, 뒤 사진이 겹쳐 바뀐다.
 */
export interface Backdrop {
  slug: string
  setSlug: (slug: string) => void
}

export const BackdropContext = createContext<Backdrop>({ slug: 'negroni', setSlug: () => undefined })

export function useBackdrop(): Backdrop {
  return useContext(BackdropContext)
}

/** 사진을 녹이는 SVG 필터 id (Shell이 한 번 깐다) */
export const MELT_FILTER = 'w-melt'
