import { useDesign } from './design'
import { resolveLayout, type LayoutPage, type SiteLayout } from './layout'
import { useLabTheme } from './theme'

/** 이 페이지의 구조 — 기본 < 후보(layout) < 디자인 페이지의 "구조 바꿔 보기" */
export function useSiteLayout(): SiteLayout {
  const theme = useLabTheme()
  const { state } = useDesign()
  return resolveLayout(theme.layout, state.layout)
}

export function usePageLayout<K extends LayoutPage>(page: K): SiteLayout[K] {
  return useSiteLayout()[page]
}
