import { useSyncExternalStore } from 'react'

/**
 * 움직임을 멈춰야 하는가 — OS "동작 줄이기" 또는 품질 lite.
 * CSS 전환은 site.css가 0ms로 막지만, JS로 도는 움직임(rAF · 자동 넘김 · 스크롤 시차)은 이 값을 보고 직접 멈춘다.
 */
const REDUCE = '(prefers-reduced-motion: reduce)'

function calmNow(): boolean {
  if (typeof window === 'undefined') return true
  return window.matchMedia(REDUCE).matches || document.documentElement.dataset.quality === 'lite'
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(REDUCE)
  media.addEventListener('change', onChange)
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-quality'] })
  return () => {
    media.removeEventListener('change', onChange)
    observer.disconnect()
  }
}

export function useCalm(): boolean {
  return useSyncExternalStore(subscribe, calmNow, () => true)
}
