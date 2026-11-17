import { useEffect, useState } from 'react'
import { SPRINGS, springSamples, type Spring } from '../motion/spring'
import { displacementMapUrl, type Lens } from './refraction'

/**
 * 굴절 렌즈 공용 부품 — Glass(가장자리 굴절) · GlassLens(움직이는 맑은 렌즈)가 함께 쓴다.
 * 변위 맵은 요소 크기 · 모서리가 바뀔 때만 다시 만든다. 강도(feDisplacementMap scale) 변화는 이벤트 때만 짧게 돈다 — 쉬는 동안 비용 0.
 */
export interface LensMap {
  key: string
  url: string
  width: number
  height: number
}

function cornerRadius(el: HTMLElement, width: number, height: number): number {
  const raw = getComputedStyle(el).borderTopLeftRadius
  const value = parseFloat(raw) || 0
  return raw.endsWith('%') ? (Math.min(width, height) * value) / 100 : value
}

/** 요소 크기 · 모서리에 맞춘 변위 맵 (ResizeObserver → rAF) */
export function useLensMap(node: HTMLElement | null, lens: Lens | undefined): LensMap | null {
  const [map, setMap] = useState<LensMap | null>(null)

  useEffect(() => {
    if (!node || !lens) return
    let frame = 0
    const build = () => {
      // offset*는 transform(눌림 · 늘어남)의 영향을 받지 않는다
      const width = node.offsetWidth
      const height = node.offsetHeight
      if (!width || !height) return
      const radius = cornerRadius(node, width, height)
      const key = `${width}×${height}·${radius}·${lens.bezel}`
      setMap((prev) =>
        prev?.key === key
          ? prev
          : { key, url: displacementMapUrl(width, height, radius, lens.bezel), width, height },
      )
    }
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(build)
    })
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [node, lens])

  return node && lens ? map : null
}

/** 한 화면 굴절 표면 수 (DESIGN_SYSTEM §9.3) — 넘으면 개발 모드 경고 */
export const MAX_REFRACTING = 2
let refractingCount = 0

export function useRefractionBudget(active: boolean, label: string) {
  useEffect(() => {
    if (!active) return
    refractingCount += 1
    if (import.meta.env.DEV && refractingCount > MAX_REFRACTING) {
      console.warn(
        `[Glass] 굴절 표면 ${refractingCount}개(${label}) — 한 화면 최대 ${MAX_REFRACTING}개 (DESIGN_SYSTEM §9.3)`,
      )
    }
    return () => {
      refractingCount -= 1
    }
  }, [active, label])
}

export function prefersReducedMotion(): boolean {
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * 굴절 강도를 스프링으로 바꾼다 (누를 때 부풀고, 놓으면 출렁이며 돌아온다).
 * 진행 중이던 변화는 그 자리에서 이어받는다. 반환값으로 중간에 멈출 수 있다.
 */
export function tweenLensScale(
  el: SVGFEDisplacementMapElement | null,
  to: number,
  spring: Spring = SPRINGS.expressiveFastSpatial,
): () => void {
  if (!el) return () => {}
  const from = el.scale.baseVal
  if (prefersReducedMotion() || Math.abs(to - from) < 0.5) {
    el.setAttribute('scale', String(to))
    return () => {}
  }
  const { values, step } = springSamples(spring)
  const start = performance.now()
  let frame = requestAnimationFrame(function tick(now) {
    const i = Math.min(Math.round((now - start) / step), values.length - 1)
    el.setAttribute('scale', Math.round(from + (to - from) * (values[i] ?? 1)).toString())
    if (i < values.length - 1) frame = requestAnimationFrame(tick)
  })
  return () => cancelAnimationFrame(frame)
}
