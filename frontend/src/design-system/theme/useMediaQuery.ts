import { useSyncExternalStore } from 'react'

/** matchMedia 구독 — OS 설정(다크 · 동작 줄이기 · 투명도 줄이기)이 실행 중에 바뀌어도 반영된다 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia?.(query)
      mql?.addEventListener('change', onChange)
      return () => mql?.removeEventListener('change', onChange)
    },
    () => !!window.matchMedia?.(query).matches,
    () => false,
  )
}
