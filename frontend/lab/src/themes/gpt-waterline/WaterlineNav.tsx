import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react'
import { Glass } from '@ds/glass/Glass'
import { GlassLens } from '@ds/glass/GlassLens'
import { LENS_FEEL, type LensBox } from '@ds/glass/lensMotion'
import { useLensMotionMode, useLensMover } from '@ds/glass/useLensMover'

const inlineOutset = 3
const blockOutset = 15

type NavProps = ComponentPropsWithoutRef<'nav'> & { activeKey: string }

export function WaterlineNav({ activeKey, className, children, ...props }: NavProps) {
  const nav = useRef<HTMLElement>(null)
  const [lens, setLens] = useState<HTMLSpanElement | null>(null)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  const mover = useLensMover(lens, displacement, LENS_FEEL.vivid)
  const mode = useLensMotionMode()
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
      const width = first.offsetWidth + inlineOutset * 2
      const height = first.offsetHeight + blockOutset * 2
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
      mover?.moveTo(box, animate ? mode : 'instant')
    }
    place(true)
    const observer = new ResizeObserver(() => place(false))
    observer.observe(bar)
    for (const control of bar.children) {
      if (control.matches('a, button')) observer.observe(control)
    }
    return () => observer.disconnect()
  }, [activeKey, lens, mode, mover])

  return (
    <nav ref={nav} className={`wl-moving-nav ${className ?? ''}`} {...props}>
      <Glass variant="dock" className="wl-nav-surface" refract={false} aria-hidden />
      <GlassLens className="wl-follow-lens" ref={setLens} displacementRef={displacement} />
      {children}
    </nav>
  )
}
