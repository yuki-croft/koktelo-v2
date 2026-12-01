import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { displacementMapUrl } from './liquid-refraction'

interface Option {
  value: string
  label: string
}

interface Placement {
  left: number
  edge: number
  anchorWidth: number
  anchorHeight: number
  width: number
  listHeight: number
  above: boolean
}

const rowHeight = 44
const edgeGap = 12

function place(button: HTMLElement, rows: number): Placement {
  const box = button.getBoundingClientRect()
  const viewport = document.documentElement
  const desired = Math.min(rows * rowHeight + 8, 272)
  const dock = document.querySelector('.wl-nav')?.getBoundingClientRect()
  const bottom = dock && dock.top > box.bottom ? dock.top : viewport.clientHeight
  const below = bottom - box.bottom - edgeGap
  const aboveSpace = box.top - edgeGap
  const above = below < desired && aboveSpace > below

  return {
    left: box.left,
    edge: above ? box.bottom : box.top,
    anchorWidth: box.width,
    anchorHeight: box.height,
    width: Math.min(
      box.width * 1.2,
      Math.max(box.width, viewport.clientWidth - box.left - edgeGap),
    ),
    listHeight: Math.max(rowHeight, Math.min(desired, above ? aboveSpace : below)),
    above,
  }
}

function moveLens(viewport: HTMLElement, position: number) {
  const middle = rowHeight / 2
  const top = Math.min(Math.max(middle, position), Math.max(middle, viewport.clientHeight - middle))
  viewport.style.setProperty('--liquid-lens-y', `${top}px`)
}

function alignLens(list: HTMLUListElement | null, viewport: HTMLDivElement | null, active: number) {
  const item = list?.children[active] as HTMLElement | undefined
  if (!list || !item || !viewport || viewport.hasAttribute('data-pointing')) return
  const top = item.offsetTop
  const bottom = top + item.offsetHeight
  if (top < list.scrollTop) list.scrollTop = top
  if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
  moveLens(viewport, top + item.offsetHeight / 2 - list.scrollTop)
}

export function LiquidSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string
  value: string
  options: readonly Option[]
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState<Placement>()
  const [active, setActive] = useState(0)
  const selected = options.findIndex((option) => option.value === value)
  const shown = options[selected]?.label ?? options[0]?.label ?? label
  const visible = open && !disabled && options.length > 0

  function show(index = selected) {
    if (!button.current || disabled || options.length === 0) return
    windowRef.current?.removeAttribute('data-pointing')
    setPlacement(place(button.current, options.length))
    setActive(Math.max(index, 0))
    setOpen(true)
  }

  function select(index: number) {
    const option = options[index]
    if (!option) return
    setOpen(false)
    if (option.value !== value) onChange(option.value)
    button.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    const element = panel.current
    if (!element) return
    if (visible && !element.matches(':popover-open')) {
      element.showPopover()
      button.current?.focus({ preventScroll: true })
    }
    if (!visible && element.matches(':popover-open')) element.hidePopover()
  }, [visible])

  useLayoutEffect(() => {
    if (visible) alignLens(list.current, windowRef.current, active)
  }, [active, visible, placement])

  useEffect(() => {
    if (!visible) return
    let frame = 0
    function outside(event: globalThis.PointerEvent) {
      const node = event.target
      if (node instanceof Node && !button.current?.contains(node) && !panel.current?.contains(node))
        setOpen(false)
    }
    function updatePlacement() {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        if (!button.current) return
        const bounds = button.current.getBoundingClientRect()
        if (bounds.bottom <= 0 || bounds.top >= document.documentElement.clientHeight)
          setOpen(false)
        else setPlacement(place(button.current, options.length))
      })
    }
    function onScroll(event: Event) {
      if (!(event.target instanceof Node && panel.current?.contains(event.target)))
        updatePlacement()
    }
    document.addEventListener('pointerdown', outside, true)
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [options.length, visible])

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key
    if (key === 'Tab') {
      setOpen(false)
      return
    }
    if (key === 'Escape' && visible) {
      event.preventDefault()
      setOpen(false)
      return
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (visible) select(active)
      else show()
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return
    event.preventDefault()
    windowRef.current?.removeAttribute('data-pointing')
    const last = options.length - 1
    const target =
      key === 'Home'
        ? 0
        : key === 'End'
          ? last
          : Math.min(last, Math.max(0, active + (key === 'ArrowDown' ? 1 : -1)))
    if (visible) setActive(target)
    else
      show(
        key === 'Home'
          ? 0
          : key === 'End'
            ? last
            : selected < 0 && key === 'ArrowUp'
              ? last
              : selected,
      )
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return
    const viewport = event.currentTarget
    viewport.setAttribute('data-pointing', '')
    moveLens(viewport, event.clientY - viewport.getBoundingClientRect().top)
  }

  const style =
    placement &&
    ({
      '--liquid-left': `${placement.left}px`,
      '--liquid-edge': `${placement.edge}px`,
      '--liquid-anchor-width': `${placement.anchorWidth}px`,
      '--liquid-anchor-height': `${placement.anchorHeight}px`,
      '--liquid-width': `${placement.width}px`,
      '--liquid-list-height': `${placement.listHeight}px`,
    } as CSSProperties)

  return (
    <div className="liquid-select" data-open={visible || undefined}>
      <button
        ref={button}
        type="button"
        className="liquid-trigger"
        role="combobox"
        aria-label={label}
        aria-expanded={visible}
        aria-controls={`${id}-list`}
        aria-haspopup="listbox"
        aria-activedescendant={visible && options[active] ? `${id}-${active}` : undefined}
        disabled={disabled || options.length === 0}
        onKeyDown={onKeyDown}
        onClick={() => (visible ? setOpen(false) : show())}
      >
        <span>{shown}</span>
        <ChevronDown size={16} aria-hidden />
      </button>

      <div
        ref={panel}
        popover="manual"
        className="liquid-panel"
        aria-hidden={!visible}
        data-above={placement?.above || undefined}
        style={style}
      >
        <div
          className="liquid-lid"
          aria-hidden
          onClick={() => {
            setOpen(false)
            button.current?.focus({ preventScroll: true })
          }}
        >
          <span>{shown}</span>
          <ChevronDown size={16} />
        </div>
        <div
          ref={windowRef}
          className="liquid-options"
          onPointerMove={onPointerMove}
          onPointerLeave={(event) => {
            event.currentTarget.removeAttribute('data-pointing')
            alignLens(list.current, event.currentTarget, active)
          }}
        >
          {placement && (
            <OptionLens
              filterId={`${id}-refraction`}
              width={Math.max(1, Math.round(placement.width - 12))}
            />
          )}
          <ul
            ref={list}
            className="liquid-listbox"
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={option.value === value}
                data-active={index === active || undefined}
                onClick={() => select(index)}
              >
                <span>{option.label}</span>
                {option.value === value && <Check size={15} aria-hidden />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function OptionLens({ filterId, width }: { filterId: string; width: number }) {
  const map = useMemo(() => {
    const canRefract =
      /\b(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent) &&
      window.matchMedia('(any-hover: hover)').matches
    return canRefract ? displacementMapUrl(width, rowHeight, 16, 10) : ''
  }, [width])

  return (
    <>
      {map && (
        <svg className="liquid-optics" aria-hidden focusable="false">
          <filter
            id={filterId}
            x="0"
            y="0"
            width={width}
            height={rowHeight}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={map} width={width} height={rowHeight} result="lens" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lens"
              scale="10"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      <span
        className="liquid-option-lens"
        aria-hidden
        style={map ? { backdropFilter: `url("#${filterId}")` } : undefined}
      />
    </>
  )
}
