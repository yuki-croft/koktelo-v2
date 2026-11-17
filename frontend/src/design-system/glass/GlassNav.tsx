import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type Ref,
} from 'react'
import { REDUCED_MOTION } from '../quality/detect'
import { useQuality } from '../quality/QualityContext'
import { useMediaQuery } from '../theme/useMediaQuery'
import { Glass } from './Glass'
import styles from './Glass.module.css'
import { GlassLens } from './GlassLens'
import { LensMover, type LensBox, type LensMotionMode } from './lensMotion'
import { LENS_OPTICS } from './refraction'

/**
 * 하단 내비 캡슐 + 선택 렌즈 — D-004 M-4 · D-005 M-2(Alidoost 필수 사례) · D-006 잠정.
 *   - 바깥: dock 재질(서리 · 베벨) — 굴절은 바깥이 아니라 안쪽 렌즈 하나로 옮겨 굴절 예산 1개만 쓴다.
 *   - 안쪽: 선택 항목을 따라 움직이는 맑은 렌즈. 지나가는 아이콘 · 글자가 렌즈 가장자리에서 휜다.
 *   - 선택 항목은 `aria-current`로 찾는다 (NavLink는 자동으로 붙인다). 렌즈는 장식 — 의미는 항목이 전달한다.
 *   - 탭은 바로 반영되고 렌즈는 뒤따른다 (렌즈 도착을 기다리지 않는다).
 * 바깥 재질을 nav 자신이 아니라 형제 면(span)에 둔다: nav가 backdrop-filter를 가지면 backdrop root가 되어
 * 렌즈가 반투명한 캡슐만 표본으로 써서 원래 글자가 겹쳐 보인다(잔상).
 * 항목(자식)은 쓰는 쪽이 꾸민다. 같은 너비로 두면 렌즈 크기가 안 바뀌어 변위 맵을 다시 만들지 않는다.
 */
type GlassNavProps = Omit<ComponentPropsWithRef<'nav'>, 'ref'> & {
  /** 바뀌면 렌즈가 aria-current 항목으로 움직인다 (예: 현재 경로) */
  activeKey: unknown
  ref?: Ref<HTMLElement | null>
}

/** 렌즈가 항목보다 바깥으로 나오는 폭 (px) — 가운데 맑은 영역에 라벨이 들어가게 */
const LENS_OUTSET = 4

function activeBox(nav: HTMLElement): LensBox | null {
  const item = nav.querySelector<HTMLElement>('[aria-current]:not([aria-current="false"])')
  if (!item) return null
  const navRect = nav.getBoundingClientRect()
  const rect = item.getBoundingClientRect()
  return {
    x: rect.left - navRect.left - nav.clientLeft - LENS_OUTSET,
    y: rect.top - navRect.top - nav.clientTop - LENS_OUTSET,
    width: item.offsetWidth + LENS_OUTSET * 2,
    height: item.offsetHeight + LENS_OUTSET * 2,
  }
}

export function GlassNav({ activeKey, className, children, ref, ...rest }: GlassNavProps) {
  const { quality } = useQuality()
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const [nav, setNav] = useState<HTMLElement | null>(null)
  const [lens, setLens] = useState<HTMLSpanElement | null>(null)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  const mover = useRef<LensMover | null>(null)

  const mode: LensMotionMode =
    reducedMotion || quality === 'lite' ? 'instant' : quality === 'standard' ? 'ease' : 'spring'

  useImperativeHandle<HTMLElement | null, HTMLElement | null>(ref, () => nav, [nav])

  // 선택이 바뀌면 렌즈를 옮긴다 (그리기 전에 — 첫 화면에서 렌즈가 날아오지 않게)
  useLayoutEffect(() => {
    if (!nav || !lens) return
    if (mover.current?.el !== lens) {
      mover.current?.stop()
      mover.current = new LensMover(lens, () => displacement.current, LENS_OPTICS.scale)
    }
    const box = activeBox(nav)
    lens.toggleAttribute('data-empty', !box)
    if (box) mover.current.moveTo(box, mode)
  }, [nav, lens, activeKey, mode])

  // 크기가 바뀌면(회전 · 글자 크기) 애니메이션 없이 다시 맞춘다
  useEffect(() => {
    if (!nav) return
    const observer = new ResizeObserver(() => {
      const box = activeBox(nav)
      if (box && mover.current) mover.current.moveTo(box, 'instant')
    })
    observer.observe(nav)
    return () => {
      observer.disconnect()
      mover.current?.stop()
    }
  }, [nav])

  return (
    <nav ref={setNav} className={[styles.nav, className].filter(Boolean).join(' ')} {...rest}>
      <Glass variant="dock" refract={false} className={styles.navSurface} aria-hidden />
      {children}
      <GlassLens ref={setLens} displacementRef={displacement} />
    </nav>
  )
}
