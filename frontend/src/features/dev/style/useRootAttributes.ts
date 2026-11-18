import { useSyncExternalStore } from 'react'

const WATCHED = [
  'data-theme',
  'data-quality',
  'data-scheme',
  'data-font',
  'data-typeset',
  'data-shape',
  'data-card',
  'data-group',
  'data-surface',
  'data-refine',
]

/**
 * <html>의 테마 · 품질 · D-001 비교 속성이 바뀔 때마다 다시 그리게 한다.
 * (프로바이더의 effect가 자식 effect보다 늦게 돌기 때문에 MutationObserver로 실제 변경을 기다린다)
 */
export function useRootAttributes(): string {
  return useSyncExternalStore(
    (onChange) => {
      const observer = new MutationObserver(onChange)
      observer.observe(document.documentElement, { attributes: true, attributeFilter: WATCHED })
      return () => observer.disconnect()
    },
    () => WATCHED.map((a) => document.documentElement.getAttribute(a) ?? '').join('|'),
    () => '',
  )
}
