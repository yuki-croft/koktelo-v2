import { useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react'
import { Glass } from '../glass/Glass'
import { LENS_FEEL, type LensBox } from '../glass/lensMotion'
import { useLensMotionMode, useLensMover } from '../glass/useLensMover'

const lensSize = {
  main: { inline: 2, block: 2 }, // 사방 같은 틈(3px) — 바와 렌즈의 캡슐 R이 동심이 된다
  photo: { inline: 0, block: 2 },
  methods: { inline: -4, block: -5 },
  editor: { inline: -3, block: -4 },
  library: { inline: -3, block: -3 },
  dock: { inline: 2, block: 2 }, // 하단 독과 같은 렌즈: 사방 3px 틈, 바와 동심 캡슐 (1-Pager 018)
}

/**
 * CSS 앵커 위치를 쓸 수 있으면 렌즈의 쉬는 자리 · 크기는 CSS가 고른 칸에 붙인다(controls.css).
 * 창 폭을 끌어 바꾸는 동안 JS가 한 프레임 늦게 따라가며 렌즈가 칸에서 떨어지던 문제를 없앤다 (2026-11-24 사용자 보고).
 * JS는 칸을 옮길 때 미끄러지는 움직임만 맡는다. 못 쓰는 브라우저는 예전처럼 JS로 재서 둔다.
 */
const anchored = typeof CSS !== 'undefined' && CSS.supports?.('anchor-name', '--wl-lens') === true

/** theme.css의 모바일 경계 — 이 폭 이하에서 주 내비 칸이 아이콘 위 · 글자 아래로 바뀐다 */
const stackedQuery = '(max-width: 780px)'
/** refine.css "내비 모바일 전환"의 전환 시간 · 곡선과 같아야 한다 (emphasized) */
const stackMotion = { duration: 420, easing: 'cubic-bezier(0.2, 0, 0, 1)' }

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

  // 주 내비가 모바일 배치(아이콘 위 · 글자 아래)로 바뀌거나 돌아올 때 아이콘 · 글자가 옛 자리에서 새 자리로 미끄러진다 (FLIP).
  // 크기 · 높이 · 폭은 CSS 전환이 맡는다 (refine.css "내비 모바일 전환").
  useEffect(() => {
    const bar = nav.current
    if (!bar || appearance !== 'main') return
    const media = window.matchMedia(stackedQuery)
    const parts = () =>
      [...bar.querySelectorAll<Element>(':scope > :is(a, button) > :is(svg, .kt-icon, .wl-nav-label)')]
    /** 칸 가운데에서 본 아이콘 · 글자 가운데 — 같은 배치 안에서는 칸 크기가 바뀌어도 거의 그대로다 */
    const offsets = () =>
      parts().map((part) => {
        const box = part.getBoundingClientRect()
        const cell = part.parentElement?.getBoundingClientRect() ?? box
        return {
          x: box.left + box.width / 2 - (cell.left + cell.width / 2),
          y: box.top + box.height / 2 - (cell.top + cell.height / 2),
        }
      })
    let before = offsets()
    let settle = 0
    function change() {
      const after = offsets()
      const quiet =
        document.documentElement.dataset.quality === 'lite' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!quiet) {
        parts().forEach((part, i) => {
          const from = before[i]
          const to = after[i]
          if (!from || !to) return
          const dx = from.x - to.x
          const dy = from.y - to.y
          if (Math.hypot(dx, dy) < 0.5) return
          part.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], {
            duration: stackMotion.duration,
            easing: stackMotion.easing,
          })
        })
      }
      // 전환(크기 · 간격)이 끝난 뒤의 자리를 다음 전환의 출발점으로 둔다
      window.clearTimeout(settle)
      settle = window.setTimeout(() => (before = offsets()), stackMotion.duration + 40)
    }
    void document.fonts?.ready.then(() => (before = offsets()))
    media.addEventListener('change', change)
    return () => {
      media.removeEventListener('change', change)
      window.clearTimeout(settle)
    }
  }, [appearance])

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
