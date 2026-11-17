import {
  useId,
  useImperativeHandle,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type Ref,
} from 'react'
import { useQuality } from '../quality/QualityContext'
import styles from './Glass.module.css'
import { LensFilter } from './LensFilter'
import { canRefract, LENS_OPTICS, type Lens } from './refraction'
import { useLensMap, useRefractionBudget } from './useLens'

/**
 * 움직이는 맑은 렌즈 — 같은 부품 안에서 선택 위치를 따라다니는 유리 (D-004 M-4 통제된 예외, D-006 잠정).
 *   - 내비 선택 렌즈(GlassNav) · 스위치 손잡이(GPT Switch)가 쓴다. 독립 카드끼리 겹치는 "글래스 위 글래스"는 여전히 금지.
 *   - 블러 없음: 아래 아이콘 · 글자를 가장자리에서만 휘게 하고 가운데는 그대로 보인다 (정착 상태의 글자는 선명).
 *   - liquid + Chromium: 굴절 렌즈를 내용 **위**에 / 그 밖: 선택 컨테이너 색 알약을 내용 **아래**에.
 *   - 위치 · 크기 · 모션은 쓰는 쪽이 정한다 (className · style · ref). 장식이라 aria-hidden.
 * 표면 수(최대 4)에는 넣지 않고 굴절 수(최대 2)에만 넣는다 — 부모 글래스와 한 몸이다.
 */
type GlassLensProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  optics?: Lens
  /** 굴절 강도를 움직임에 맞춰 바꿀 때 (GlassNav) */
  displacementRef?: Ref<SVGFEDisplacementMapElement>
}

export function GlassLens({
  optics = LENS_OPTICS,
  displacementRef,
  className,
  style,
  ref,
  ...rest
}: GlassLensProps) {
  const { quality } = useQuality()
  const [node, setNode] = useState<HTMLSpanElement | null>(null)
  const filterId = `kt-lens-${useId().replace(/[^\w-]/g, '')}`
  const lens = quality === 'liquid' && canRefract() ? optics : undefined
  const map = useLensMap(node, lens)
  const refracting = !!(lens && map)

  useImperativeHandle<HTMLSpanElement | null, HTMLSpanElement | null>(
    ref as Ref<HTMLSpanElement | null> | undefined,
    () => node,
    [node],
  )
  useRefractionBudget(refracting, 'lens')

  return (
    <>
      <span
        ref={setNode}
        aria-hidden
        className={[styles.lens, className].filter(Boolean).join(' ')}
        data-refract={refracting || undefined}
        style={
          refracting
            ? ({ ...style, '--kt-glass-filter': `url(#${filterId})` } as CSSProperties)
            : style
        }
        {...rest}
      />
      {lens && map && (
        <LensFilter id={filterId} map={map} scale={lens.scale} displacementRef={displacementRef} />
      )}
    </>
  )
}
