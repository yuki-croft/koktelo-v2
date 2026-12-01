import type { Ref } from 'react'
import { createPortal } from 'react-dom'
import styles from './Glass.module.css'
import type { LensMap } from './useLens'

/**
 * 굴절 SVG 필터 — body 끝에 포털로 둔다. backdrop-filter: url(#id)가 참조한다 (Chromium 전용, canRefract()).
 * displacementRef로 강도(scale)를 짧게 바꿀 수 있다 (누름 · 렌즈 이동 중).
 */
export function LensFilter({
  id,
  map,
  scale,
  displacementRef,
}: {
  id: string
  map: LensMap
  scale: number
  displacementRef?: Ref<SVGFEDisplacementMapElement>
}) {
  return createPortal(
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
          ref={displacementRef}
          in="SourceGraphic"
          in2="lens"
          scale={scale}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>,
    document.body,
  )
}
