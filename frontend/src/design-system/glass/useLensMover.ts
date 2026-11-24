import { useEffect, useMemo, type RefObject } from 'react'
import { REDUCED_MOTION } from '../quality/detect'
import { useQuality } from '../quality/QualityContext'
import { useMediaQuery } from '../theme/useMediaQuery'
import { LENS_FEEL, LensMover, type LensFeel, type LensMotionMode } from './lensMotion'
import { LENS_OPTICS } from './refraction'

/**
 * 렌즈 이동 엔진의 공용 사용법 — GlassNav와 Switch(GPT)가 같은 방식으로 쓴다 (D-006 M-2 #4).
 *   const [thumb, setThumb] = useState<HTMLSpanElement | null>(null)   // <GlassLens ref={setThumb} … />
 *   const mover = useLensMover(thumb, displacementRef)
 *   const mode = useLensMotionMode()
 *   useLayoutEffect(() => { mover?.moveTo(box, mode) }, [mover, mode, 선택값])
 * 렌즈 요소 · 느낌이 바뀌거나 언마운트되면 진행 중인 애니메이션 · rAF를 멈춘다.
 */
export function useLensMover(
  lens: HTMLElement | null,
  displacement: RefObject<SVGFEDisplacementMapElement | null>,
  feel: LensFeel = LENS_FEEL.calm,
  /** 크기 · 쉬는 자리를 CSS 앵커가 정할 때 (WaterlineNav) — 이동기는 transform 어긋남만 움직인다 */
  sizeFromCss = false,
): LensMover | null {
  const mover = useMemo(
    () =>
      lens
        ? new LensMover(lens, () => displacement.current, LENS_OPTICS.scale, feel, sizeFromCss)
        : null,
    [lens, displacement, feel, sizeFromCss],
  )
  useEffect(() => () => mover?.stop(), [mover])
  return mover
}

/** liquid = 스프링 · standard = 표준 이징 · lite · 동작 줄이기 = 즉시 */
export function useLensMotionMode(): LensMotionMode {
  const { quality } = useQuality()
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  if (reducedMotion || quality === 'lite') return 'instant'
  return quality === 'standard' ? 'ease' : 'spring'
}
