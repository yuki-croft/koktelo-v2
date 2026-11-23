import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Glass } from '@ds/glass/Glass'

/** 단일 선택 메뉴. 초점과 목록 스크롤은 열려 있는 메뉴 안에서만 옮긴다. */
export function FilterMenu({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  const [active, setActive] = useState(0)

  function show(index = options.indexOf(value)) {
    const button = trigger.current
    if (!button) return
    const box = button.getBoundingClientRect()
    const narrow = window.matchMedia('(max-width: 780px)').matches
    const desired = Math.min(44 * options.length + 10, 274)
    const below = window.innerHeight - box.bottom - (narrow ? 86 : 12)
    const upper = box.top - 12
    const openAbove = desired > below && upper > below
    const height = Math.max(44, Math.min(desired, openAbove ? upper : below))
    const viewportWidth = document.documentElement.clientWidth
    const margin = 12
    const width = Math.min(viewportWidth - margin * 2, Math.max(box.width + 12, 120))
    const centeredLeft = box.left + (box.width - width) / 2
    const left = Math.max(margin, Math.min(centeredLeft, viewportWidth - margin - width))
    root.current?.style.setProperty('--wl-menu-height', `${Math.floor(height)}px`)
    root.current?.style.setProperty('--wl-menu-width', `${width}px`)
    root.current?.style.setProperty('--wl-menu-offset', `${left - box.left}px`)
    setAbove(openAbove)
    setActive(Math.max(0, index))
    setOpen(true)
  }
  function close() {
    trigger.current?.focus({ preventScroll: true })
    setOpen(false)
  }
  useLayoutEffect(() => {
    if (!open) return
    const item = root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')[active]
    const list = item?.parentElement
    if (!item || !list) return
    item.focus({ preventScroll: true })
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight
  }, [open, active])
  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  function move(event: KeyboardEvent) {
    const last = options.length - 1
    switch (event.key) {
      case 'ArrowDown':
        setActive((active + 1) % options.length)
        break
      case 'ArrowUp':
        setActive((active + last) % options.length)
        break
      case 'Home':
        setActive(0)
        break
      case 'End':
        setActive(last)
        break
      case 'Escape':
        close()
        break
      case 'Tab':
        close()
        return
      default:
        return
    }
    event.preventDefault()
  }
  return (
    <div
      ref={root}
      className="wl-list"
      data-open={open || undefined}
      data-above={above || undefined}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <Glass variant="dock" refract={false} aria-hidden className="wl-list-liquid" />
      <button
        ref={trigger}
        type="button"
        className="wl-list-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            show(e.key === 'ArrowUp' ? options.length - 1 : 0)
          }
        }}
      >
        <small>{label}</small>
        <span>{value}</span>
        <ChevronDown size={15} aria-hidden />
      </button>
      {open && (
        <div id={id} role="menu" aria-label={label} className="wl-list-menu" onKeyDown={move}>
          {options.map((item, i) => (
            <button
              key={item}
              type="button"
              role="menuitemradio"
              aria-checked={value === item}
              tabIndex={i === active ? 0 : -1}
              onClick={() => {
                onChange(item)
                close()
              }}
            >
              <span>{item}</span>
              {value === item && <Check size={15} aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
