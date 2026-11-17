import {
  useEffect,
  useRef,
  type ComponentPropsWithRef,
  type ElementType,
  type PointerEvent,
} from 'react'
import { useQuality } from '../quality/QualityContext'
import styles from './Glass.module.css'

/**
 * 리퀴드 글래스 프리미티브 — `backdrop-filter`를 쓰는 유일한 곳 (DESIGN_SYSTEM §9, ADR-006).
 * 쓸 수 있는 위치는 DESIGN_SYSTEM §9.1 목록뿐이다 (D-001 #7 잠정안 A′ = 5곳).
 *   bar   상단 앱 바(스크롤 시) · compact 하단 내비 캡슐
 *   fab   FAB · 확장 FAB
 *   sheet 바텀 시트 · 다이얼로그
 *   chip  이미지 위 칩 · 아이콘 버튼
 *   hero  ⚠ D-001 #7 비교 전용 — 화면에서 쓰지 않는다 (잠정 제외)
 * 품질 모드: liquid = 블러 + 채도 + 하이라이트 + 반사광 / standard = 블러 / lite = 불투명 표면.
 */
export type GlassVariant = 'bar' | 'fab' | 'sheet' | 'chip' | 'hero'

type GlassProps<E extends ElementType> = {
  as?: E
  variant: GlassVariant
  /** liquid 모드에서 포인터를 따라가는 반사광 (기본 켬) */
  specular?: boolean
} & Omit<ComponentPropsWithRef<E>, 'as'>

const MAX_VISIBLE = 4
let mounted = 0

export function Glass<E extends ElementType = 'div'>({
  as,
  variant,
  specular = true,
  className,
  onPointerMove,
  ...rest
}: GlassProps<E>) {
  const Component: ElementType = as ?? 'div'
  const { quality } = useQuality()
  const frame = useRef(0)
  const live = quality === 'liquid' && specular

  useEffect(() => {
    mounted += 1
    if (import.meta.env.DEV && mounted > MAX_VISIBLE) {
      console.warn(
        `[Glass] 글래스 표면 ${mounted}개 — 한 화면 최대 ${MAX_VISIBLE}개 (DESIGN_SYSTEM §9.2)`,
      )
    }
    return () => {
      mounted -= 1
      cancelAnimationFrame(frame.current)
    }
  }, [])

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    onPointerMove?.(event)
    if (!live) return
    const el = event.currentTarget
    const { clientX, clientY } = event
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect()
      el.style.setProperty('--kt-glass-x', `${clientX - rect.left}px`)
      el.style.setProperty('--kt-glass-y', `${clientY - rect.top}px`)
    })
  }

  return (
    <Component
      className={[styles.glass, className].filter(Boolean).join(' ')}
      data-variant={variant}
      onPointerMove={handlePointerMove}
      {...rest}
    />
  )
}
