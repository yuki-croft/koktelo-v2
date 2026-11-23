import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react'
import { Glass } from '@ds/glass/Glass'
import { GlassLens } from '@ds/glass/GlassLens'
import { LENS_FEEL, type LensBox } from '@ds/glass/lensMotion'
import { useLensMotionMode, useLensMover } from '@ds/glass/useLensMover'

const lensSize = {
  main: { inline: -5, block: -4 },
  photo: { inline: 0, block: 2 },
  methods: { inline: -4, block: -5 },
  editor: { inline: -3, block: -4 },
  library: { inline: -3, block: -3 },
}

export type ChoiceAppearance = Exclude<keyof typeof lensSize, 'main'>
type NavProps = ComponentPropsWithoutRef<'nav'> & {
  activeKey: string
  appearance?: keyof typeof lensSize
  refract?: boolean
}

export function WaterlineNav({
  activeKey,
  appearance = 'main',
  refract = true,
  className,
  children,
  ...props
}: NavProps) {
  const nav = useRef<HTMLElement>(null)
  const [lens, setLens] = useState<HTMLSpanElement | null>(null)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  const mover = useLensMover(lens, displacement, LENS_FEEL.calm)
  const mode = useLensMotionMode()
  const slide = appearance === 'main' && mode === 'spring' ? 'ease' : mode
  const lastBox = useRef<LensBox | null>(null)

  useLayoutEffect(() => {
    const bar = nav.current
    if (!bar || !lens || !mover) return
    const item = bar.querySelector<HTMLElement>(
      ':scope > [aria-current]:not([aria-current="false"])',
    )
    lens.toggleAttribute('data-empty', !item)
    if (!item) return
    const first = bar.querySelector<HTMLElement>(':scope > :is(a, button)') ?? item

    function place(animate: boolean) {
      if (!item) return
      // Layout coordinates keep header motion and pressed styling out of the measurement.
      // Use one track as the size reference to avoid a 1px jump at fractional widths.
      const width = first.offsetWidth + lensSize[appearance].inline * 2
      const height = first.offsetHeight + lensSize[appearance].block * 2
      const box = {
        x: item.offsetLeft + (item.offsetWidth - width) / 2,
        y: item.offsetTop + (item.offsetHeight - height) / 2 + (appearance === 'main' ? 2 : 0),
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
      {refract ? (
        <GlassLens className="wl-follow-lens" ref={setLens} displacementRef={displacement} />
      ) : (
        <span className="wl-follow-lens" ref={setLens} aria-hidden />
      )}
      {children}
    </nav>
  )
}
