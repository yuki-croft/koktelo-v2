import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ElementType,
  type PointerEvent,
  type Ref,
} from 'react'
import { SPRINGS } from '../motion/spring'
import { useQuality } from '../quality/QualityContext'
import styles from './Glass.module.css'
import { LensFilter } from './LensFilter'
import { canRefract, type Lens } from './refraction'
import { tweenLensScale, useLensMap, useRefractionBudget } from './useLens'

/**
 * 리퀴드 글래스 프리미티브 — `backdrop-filter`를 쓰는 곳은 design-system/glass/ 뿐이다 (DESIGN_SYSTEM §9, ADR-006).
 * 쓸 수 있는 위치는 DESIGN_SYSTEM §9.1 목록뿐이다. 재질은 구역별로 다르다 (D-004 잠정).
 *   bar     상단 앱 바(스크롤 시)          서리 · 굴절 없음
 *   dock    하단 내비 캡슐                  탐색 틴트 · 얕은 굴절 · 베벨 (GlassNav는 굴절을 안쪽 렌즈로 옮긴다)
 *   control 사진 위 아이콘 버튼(아이콘 전용) 고정 밝은 틴트 · 강한 굴절 · 눌림
 *   action  FAB · 확장 FAB                  primary-container · 두꺼운 베벨 · 눌림 (굴절 없음)
 *   sheet   바텀 시트 · 다이얼로그          거의 불투명한 서리 · 굴절 없음
 *   hero    ⚠ D-001 #7 비교 전용 — 화면에서 쓰지 않는다 (잠정 제외)
 * 한 화면 최대: 글래스 4개 · 그중 굴절 2개 (개발 모드 경고).
 * 품질 모드: liquid = 블러 + 채도 + 베벨 + 굴절(Chromium) + 반사광 + 스프링 / standard = 블러 / lite = 불투명 틴트.
 * 모션(D-006 잠정): 누르면 줄고 놓으면 스프링으로 튕겨 돌아온다. 굴절 재질은 누르는 동안 렌즈가 부푼다.
 */
export type GlassVariant = 'bar' | 'dock' | 'control' | 'action' | 'sheet' | 'hero'

/**
 * 굴절하는 재질만 렌즈를 가진다 — 읽는 표면(bar · sheet)은 휘지 않는다.
 * action은 틴트가 84~100%라(색 대비 하한) 굴절이 보이지 않으므로 렌즈 없음 — 굴절 예산을 컨트롤에 쓴다 (D-004).
 */
const LENS: Partial<Record<GlassVariant, Lens>> = {
  dock: { bezel: 14, scale: 22 },
  control: { bezel: 22, scale: 30 },
}

/**
 * 누르는 동안 굴절 강도 배율 — 손가락 아래 유리가 눌려 두꺼워지는 느낌.
 * control 베젤 22 · 강도 30 → 42: 끌어오는 거리 21px이 베젤 폭 안 (넘으면 아이콘 잔상)
 */
const PRESS_BULGE = 1.4

const SPECULAR: Record<GlassVariant, boolean> = {
  bar: false,
  dock: true,
  control: true,
  action: true,
  sheet: false,
  hero: true,
}

type GlassProps<E extends ElementType> = {
  as?: E
  variant: GlassVariant
  /** liquid 모드에서 포인터를 따라가는 반사광 (기본: 재질별) */
  specular?: boolean
  /** liquid + Chromium 데스크톱에서 가장자리 굴절 (기본 켬, 렌즈가 있는 재질만) */
  refract?: boolean
} & Omit<ComponentPropsWithRef<E>, 'as'>

const MAX_VISIBLE = 4
let mounted = 0

export function Glass<E extends ElementType = 'div'>({
  as,
  variant,
  specular,
  refract = true,
  className,
  style,
  ref,
  onPointerMove,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  ...rest
}: GlassProps<E>) {
  const Component: ElementType = as ?? 'div'
  const { quality } = useQuality()
  const frame = useRef(0)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  const stopTween = useRef<() => void>(() => {})
  const [node, setNode] = useState<HTMLElement | null>(null)
  const filterId = `kt-lens-${useId().replace(/[^\w-]/g, '')}`

  const liquid = quality === 'liquid'
  const live = liquid && (specular ?? SPECULAR[variant])
  const lens = liquid && refract && canRefract() ? LENS[variant] : undefined
  const map = useLensMap(node, lens)
  const refracting = lens && map ? { lens, map } : null

  useImperativeHandle<HTMLElement | null, HTMLElement | null>(
    ref as Ref<HTMLElement | null> | undefined,
    () => node,
    [node],
  )

  useRefractionBudget(!!refracting, variant)

  useEffect(() => {
    mounted += 1
    if (import.meta.env.DEV && mounted > MAX_VISIBLE) {
      console.warn(
        `[Glass] 글래스 표면 ${mounted}개 — 한 화면 최대 ${MAX_VISIBLE}개 (DESIGN_SYSTEM §9.3)`,
      )
    }
    return () => {
      mounted -= 1
      cancelAnimationFrame(frame.current)
      stopTween.current()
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

  /** 누름 → 렌즈가 빠르게 부풀고(효과 스프링), 놓음 → 출렁이며 돌아온다(Expressive 스프링) */
  function bulge(pressed: boolean) {
    if (!refracting || variant !== 'control') return
    stopTween.current()
    stopTween.current = pressed
      ? tweenLensScale(
          displacement.current,
          refracting.lens.scale * PRESS_BULGE,
          SPRINGS.fastEffects,
        )
      : tweenLensScale(displacement.current, refracting.lens.scale, SPRINGS.expressiveFastSpatial)
  }

  return (
    <>
      <Component
        ref={setNode}
        className={[styles.glass, className].filter(Boolean).join(' ')}
        data-variant={variant}
        data-specular={live || undefined}
        data-refract={refracting ? true : undefined}
        style={
          refracting
            ? ({ ...style, '--kt-glass-filter': `url(#${filterId})` } as CSSProperties)
            : style
        }
        onPointerMove={handlePointerMove}
        onPointerDown={(event: PointerEvent<HTMLElement>) => {
          onPointerDown?.(event)
          bulge(true)
        }}
        onPointerUp={(event: PointerEvent<HTMLElement>) => {
          onPointerUp?.(event)
          bulge(false)
        }}
        onPointerCancel={(event: PointerEvent<HTMLElement>) => {
          onPointerCancel?.(event)
          bulge(false)
        }}
        onPointerLeave={(event: PointerEvent<HTMLElement>) => {
          onPointerLeave?.(event)
          if (event.buttons) bulge(false)
        }}
        {...rest}
      />
      {refracting && (
        <LensFilter
          id={filterId}
          map={refracting.map}
          scale={refracting.lens.scale}
          displacementRef={displacement}
        />
      )}
    </>
  )
}
