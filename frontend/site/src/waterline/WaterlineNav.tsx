import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react'
import { Glass } from '@ds/glass/Glass'
import { LENS_FEEL, type LensBox } from '@ds/glass/lensMotion'
import { useLensMotionMode, useLensMover } from '@ds/glass/useLensMover'

const lensSize = {
  main: { inline: -2, block: 2 },
  photo: { inline: 0, block: 2 },
  methods: { inline: -4, block: -5 },
  editor: { inline: -3, block: -4 },
  library: { inline: -3, block: -3 },
}

/**
 * CSS 앵커 위치를 쓸 수 있으면 렌즈의 쉬는 자리 · 크기는 CSS가 고른 칸에 붙인다(controls.css).
 * 창 폭을 끌어 바꾸는 동안 JS가 한 프레임 늦게 따라가며 렌즈가 칸에서 떨어지던 문제를 없앤다 (2026-11-24 사용자 보고).
 * JS는 칸을 옮길 때 미끄러지는 움직임만 맡는다. 못 쓰는 브라우저는 예전처럼 JS로 재서 둔다.
 */
const anchored = typeof CSS !== 'undefined' && CSS.supports?.('anchor-name', '--wl-lens') === true

export type ChoiceAppearance = Exclude<keyof typeof lensSize, 'main'>
type NavProps = ComponentPropsWithoutRef<'nav'> & {
  activeKey: string
  appearance?: keyof typeof lensSize
}

export function WaterlineNav({
  activeKey,
  appearance = 'main',
  className,
  children,
  ...props
}: NavProps) {
  const nav = useRef<HTMLElement>(null)
  const [lens, setLens] = useState<HTMLSpanElement | null>(null)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  const mover = useLensMover(lens, displacement, LENS_FEEL.calm, anchored)
  const mode = useLensMotionMode()
  const slide = appearance === 'main' && mode === 'spring' ? 'ease' : mode
  const lastBox = useRef<LensBox | null>(null)
  const lastItem = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => {
    const bar = nav.current
    if (!bar || !lens || !mover) return
    const item = bar.querySelector<HTMLElement>(
      ':scope > [aria-current]:not([aria-current="false"])',
    )
    lens.toggleAttribute('data-empty', !item)
    if (!item) return

    if (anchored) {
      bar.style.setProperty('--wl-lens-inline', `${lensSize[appearance].inline}px`)
      bar.style.setProperty('--wl-lens-block', `${lensSize[appearance].block}px`)
      const rest = { x: 0, y: 0, width: 0, height: 0 }
      const previous = lastItem.current
      lastItem.current = item
      if (!mover.placed || !previous || previous === item || !previous.isConnected) {
        mover.moveTo(rest, 'instant')
        return
      }
      // 쉬는 자리는 앵커가 이미 새 칸으로 옮겼다 — 화면에서는 지금 보이는 곳(옛 칸 쪽)에서 출발해 미끄러진다
      mover.rebase(previous.offsetLeft - item.offsetLeft, previous.offsetTop - item.offsetTop)
      mover.moveTo(rest, slide)
      return
    }

    const first = bar.querySelector<HTMLElement>(':scope > :is(a, button)') ?? item

    function place(animate: boolean) {
      if (!item) return
      // Layout coordinates keep header motion and pressed styling out of the measurement.
      // Use one track as the size reference to avoid a 1px jump at fractional widths.
      const width = first.offsetWidth + lensSize[appearance].inline * 2
      const height = first.offsetHeight + lensSize[appearance].block * 2
      const box = {
        x: item.offsetLeft + (item.offsetWidth - width) / 2,
        y: item.offsetTop + (item.offsetHeight - height) / 2,
        width,
        height,
      }
      const last = lastBox.current
      if (
        mover?.placed &&
        last?.x === box.x &&
        last.y === box.y &&
        last.width === box.width &&
        last.height === box.height
      )
        return
      lastBox.current = box
      mover?.moveTo(box, animate ? slide : 'instant')
    }
    place(true)
    const observer = new ResizeObserver(() => place(false))
    observer.observe(bar)
    for (const control of bar.children) {
      if (control.matches('a, button')) observer.observe(control)
    }
    return () => observer.disconnect()
  }, [activeKey, appearance, lens, mover, slide])

  return (
    <nav
      ref={nav}
      className={`wl-moving-nav ${className ?? ''}`}
      data-appearance={appearance}
      {...props}
    >
      <Glass variant="dock" className="wl-nav-surface" refract={false} aria-hidden />
      {/* 선택 렌즈는 굴절 없이 완전 투명 — 글자 위를 휘게 하지 않아 선명하다 (2026-11-24 사용자 요구) */}
      <span className="wl-follow-lens" ref={setLens} aria-hidden />
      {children}
    </nav>
  )
}
