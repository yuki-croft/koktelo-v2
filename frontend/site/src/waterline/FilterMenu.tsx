import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Glass } from '@ds/glass/Glass'
import { GlassLens } from '@ds/glass/GlassLens'
import { useQuality } from '@ds/quality/QualityContext'
import { IngredientGuideContext, ingredientNote } from './ingredients'

const menuOptics = { bezel: 14, scale: 24 }
/** 목록 렌즈 높이의 절반과 목록 위 · 아래 안쪽 여백 (controls.css .wl-menu-lens · .wl-menu-items와 같아야 한다) */
const lensHalf = 24
const listPad = { top: 4, bottom: 6 }

/** 단일 선택 메뉴. 초점과 목록 스크롤은 열려 있는 메뉴 안에서만 옮긴다. */
export function FilterMenu({
  label,
  value,
  options,
  onChange,
  onOpenChange,
  explainIngredients = false,
  refract = true,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
  onOpenChange?: (open: boolean) => void
  explainIngredients?: boolean
  refract?: boolean
}) {
  const id = useId()
  const explain = useContext(IngredientGuideContext)
  // 마우스를 따라다니는 목록 렌즈 · 반사광은 리퀴드에서만 (틴트 · 라이트는 고정 강조)
  const follow = useQuality().quality === 'liquid'
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  const [active, setActive] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const [pointing, setPointing] = useState(false)
  const [settled, setSettled] = useState(false)
  const updateOpen = useCallback(
    (next: boolean) => {
      setOpen(next)
      if (!next) setPointing(false)
      onOpenChange?.(next)
    },
    [onOpenChange],
  )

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
    const width = Math.min(viewportWidth - margin - box.left, box.width * 1.2)
    root.current?.style.setProperty('--wl-menu-height', `${Math.floor(height)}px`)
    root.current?.style.setProperty('--wl-menu-width', `${width}px`)
    root.current?.style.setProperty('--wl-chevron-shift', `${width - box.width}px`)
    setAbove(openAbove)
    setActive(Math.max(0, index))
    setHovered(null)
    setSettled(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    updateOpen(true)
  }
  function close() {
    trigger.current?.focus({ preventScroll: true })
    updateOpen(false)
  }
  useLayoutEffect(() => {
    if (!open) return
    const list = menu.current
    const item = list?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')[active]
    if (!item || !list) return
    item.focus({ preventScroll: true })
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight
  }, [open, active])
  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) updateOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, updateOpen])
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
    setHovered(null)
    setPointing(false)
    event.preventDefault()
  }
  return (
    <div
      ref={root}
      className="wl-list"
      data-open={open || undefined}
      data-above={above || undefined}
      onPointerMove={(event) => {
        const panel = surface.current
        if (!follow || !open || !panel || event.pointerType !== 'mouse') return
        // 메뉴 밖(버튼 · 유리 가장자리)으로 나가면 목록 렌즈를 바로 거둔다
        if (pointing && !(event.target instanceof Element && event.target.closest('.wl-list-menu'))) {
          setPointing(false)
          setHovered(null)
        }
        const bounds = panel.getBoundingClientRect()
        panel.style.setProperty('--kt-glass-x', `${event.clientX - bounds.left}px`)
        panel.style.setProperty('--kt-glass-y', `${event.clientY - bounds.top}px`)
      }}
      onPointerLeave={() => {
        setPointing(false)
        setHovered(null)
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) updateOpen(false)
      }}
    >
      <Glass
        ref={surface}
        variant="dock"
        refract={refract && open && settled && !pointing}
        aria-hidden
        className="wl-list-liquid"
        onTransitionEnd={(event) => {
          // Build the displacement map once the expanding surface has reached its final size.
          if (open && event.propertyName === 'width') setSettled(true)
        }}
      />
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
        <div
          id={id}
          role="menu"
          aria-label={label}
          className="wl-list-menu"
          data-pointing={hovered !== null || undefined}
          onKeyDown={move}
          onPointerMove={(event) => {
            if (!follow || event.pointerType !== 'mouse') return
            const list = event.currentTarget
            const box = list.getBoundingClientRect()
            // Undo the opening scale so the lens stays aligned with the pointer height.
            const y = (event.clientY - box.top) * (list.offsetHeight / box.height)
            // 목록 끝에 닿으면 렌즈는 거기서 멈춘다 (첫 칸 · 마지막 칸 위)
            const top = listPad.top + lensHalf
            const bottom = list.offsetHeight - listPad.bottom - lensHalf
            const clamped = Math.min(Math.max(y, top), Math.max(top, bottom))
            list.style.setProperty('--wl-menu-lens-y', `${clamped}px`)
            if (!pointing) setPointing(true)
          }}
          onPointerLeave={() => {
            setPointing(false)
            setHovered(null)
          }}
        >
          <div className="wl-menu-lens-clip" aria-hidden>
            {follow && pointing && <GlassLens className="wl-menu-lens" optics={menuOptics} />}
          </div>
          <div className="wl-menu-items" role="presentation" ref={menu}>
            {options.map((item, i) => (
              <button
                key={item}
                type="button"
                role="menuitemradio"
                aria-checked={value === item}
                data-hovered={i === hovered || undefined}
                tabIndex={i === active ? 0 : -1}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setHovered(i)
                }}
                onPointerLeave={() => setHovered(null)}
                onClick={() => {
                  onChange(item)
                  close()
                  if (explainIngredients && ingredientNote(item)) explain(item)
                }}
              >
                <span className="wl-menu-label">{item}</span>
                {value === item && <Check size={15} aria-hidden />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
