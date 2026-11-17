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
import { createPortal } from 'react-dom'
import { useQuality } from '../quality/QualityContext'
import styles from './Glass.module.css'
import { canRefract, displacementMapUrl, type Lens } from './refraction'

/**
 * 리퀴드 글래스 프리미티브 — `backdrop-filter`를 쓰는 유일한 곳 (DESIGN_SYSTEM §9, ADR-006).
 * 쓸 수 있는 위치는 DESIGN_SYSTEM §9.1 목록뿐이다. 재질은 구역별로 다르다 (D-004 잠정).
 *   bar     상단 앱 바(스크롤 시)          서리 · 굴절 없음
 *   dock    하단 내비 캡슐                  탐색 틴트 · 얕은 굴절 · 베벨
 *   control 사진 위 아이콘 버튼(아이콘 전용) 고정 밝은 틴트 · 강한 굴절 · 눌림
 *   action  FAB · 확장 FAB                  primary-container · 두꺼운 베벨 · 눌림 (굴절 없음)
 *   sheet   바텀 시트 · 다이얼로그          거의 불투명한 서리 · 굴절 없음
 *   hero    ⚠ D-001 #7 비교 전용 — 화면에서 쓰지 않는다 (잠정 제외)
 * 한 화면 최대: 글래스 4개 · 그중 굴절 2개 (개발 모드 경고).
 * 품질 모드: liquid = 블러 + 채도 + 베벨 + 굴절(Chromium) + 반사광 / standard = 블러 / lite = 불투명 틴트.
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
const MAX_REFRACTING = 2
let mounted = 0
let refractingCount = 0

interface LensMap {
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

/** 요소 크기 · 모서리에 맞춘 변위 맵. 크기가 바뀔 때만 다시 만든다 (ResizeObserver → rAF) */
function useLensMap(node: HTMLElement | null, lens: Lens | undefined): LensMap | null {
  const [map, setMap] = useState<LensMap | null>(null)

  useEffect(() => {
    if (!node || !lens) return
    let frame = 0
    const build = () => {
      // offset*는 transform(눌림 scale)의 영향을 받지 않는다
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

function LensFilter({ id, map, scale }: { id: string; map: LensMap; scale: number }) {
  return (
    <svg className={styles.defs} aria-hidden focusable="false">
      <filter
        id={id}
        x="0"
        y="0"
        width={map.width}
        height={map.height}
        filterUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={map.url}
          x="0"
          y="0"
          width={map.width}
          height={map.height}
          preserveAspectRatio="none"
          result="lens"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="lens"
          scale={scale}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  )
}

export function Glass<E extends ElementType = 'div'>({
  as,
  variant,
  specular,
  refract = true,
  className,
  style,
  ref,
  onPointerMove,
  ...rest
}: GlassProps<E>) {
  const Component: ElementType = as ?? 'div'
  const { quality } = useQuality()
  const frame = useRef(0)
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

  const isRefracting = !!refracting
  useEffect(() => {
    if (!isRefracting) return
    refractingCount += 1
    if (import.meta.env.DEV && refractingCount > MAX_REFRACTING) {
      console.warn(
        `[Glass] 굴절 표면 ${refractingCount}개 — 한 화면 최대 ${MAX_REFRACTING}개 (DESIGN_SYSTEM §9.3)`,
      )
    }
    return () => {
      refractingCount -= 1
    }
  }, [isRefracting])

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
        {...rest}
      />
      {refracting &&
        createPortal(
          <LensFilter id={filterId} map={refracting.map} scale={refracting.lens.scale} />,
          document.body,
        )}
    </>
  )
}
