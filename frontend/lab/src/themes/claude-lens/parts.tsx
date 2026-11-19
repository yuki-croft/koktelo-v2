import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Cocktail } from '../../data/cocktails'

const ORB = 156

interface Size {
  w: number
  h: number
}

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState<Size>({ w: 0, h: 0 })
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}

/** 렌즈 안 사진 복사본의 위치 — 렌즈 중심 아래의 점이 scale배로 보이게 (backdrop-filter 아님) */
function innerStyle(size: Size, x: number, y: number, scale: number, d: number): CSSProperties {
  return {
    width: size.w * scale,
    height: size.h * scale,
    left: d / 2 - x * scale,
    top: d / 2 - y * scale,
  }
}

/**
 * 유리 구슬 무대 — 사진 위의 구체 렌즈로 잔을 들여다본다 (D-012 C3, 올라퍼 엘리아슨).
 * 마우스: 따라온다. 터치: 끌어서 옮긴다. 키보드: 렌즈 손잡이에 초점 → 화살표.
 * invert = 구체처럼 상이 뒤집힌다(홈 첫 장면), 아니면 돋보기(상세).
 */
export function LensStage({
  src,
  alt,
  invert = false,
  scale = 1.8,
  className = '',
  children,
}: {
  src: string
  alt: string
  invert?: boolean
  scale?: number
  className?: string
  children?: ReactNode
}) {
  const [ref, size] = useSize<HTMLDivElement>()
  const [pos, setPos] = useState({ fx: 0.6, fy: 0.42 })
  const dragging = useRef(false)

  function moveTo(clientX: number, clientY: number) {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setPos({
      fx: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      fy: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    })
  }

  function onKey(event: KeyboardEvent<HTMLButtonElement>) {
    const step = event.shiftKey ? 0.12 : 0.04
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const d = delta[event.key]
    if (!d) return
    event.preventDefault()
    setPos((p) => ({ fx: Math.min(1, Math.max(0, p.fx + d[0])), fy: Math.min(1, Math.max(0, p.fy + d[1])) }))
  }

  const x = pos.fx * size.w
  const y = pos.fy * size.h
  return (
    <div
      ref={ref}
      className={`l-stage ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') moveTo(e.clientX, e.clientY)
      }}
    >
      <img className="l-stage-img" src={src} alt={alt} decoding="async" />
      {size.w > 0 && (
        <div className="l-orb" style={{ width: ORB, height: ORB, left: x - ORB / 2, top: y - ORB / 2 }} aria-hidden="true">
          <div className="l-orb-view" data-invert={invert || undefined}>
            <img src={src} alt="" style={innerStyle(size, x, y, scale, ORB)} />
          </div>
        </div>
      )}
      <button
        type="button"
        className="l-orb-handle"
        style={{ width: ORB, height: ORB, left: x - ORB / 2, top: y - ORB / 2 }}
        aria-label="유리 구슬 — 끌거나 화살표 키로 움직여 들여다보기"
        onKeyDown={onKey}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse') return
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (dragging.current) moveTo(e.clientX, e.clientY)
        }}
        onPointerUp={() => {
          dragging.current = false
        }}
        onPointerCancel={() => {
          dragging.current = false
        }}
      />
      {children}
    </div>
  )
}

/** 렌즈로 둘러보기 — 사진 격자 위를 돋보기 하나가 따라다닌다 (마우스만, 터치는 바로 누름) */
export function LoupeGrid({ items }: { items: Cocktail[] }) {
  const grid = useRef<HTMLDivElement>(null)
  const [loupe, setLoupe] = useState<{ src: string; x: number; y: number; style: CSSProperties } | null>(null)
  const D = 132
  const S = 2

  function onMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || !grid.current) return
    const tile = (event.target as HTMLElement).closest<HTMLElement>('.l-tile-photo')
    const img = tile?.querySelector('img')
    if (!tile || !img) {
      setLoupe(null)
      return
    }
    const g = grid.current.getBoundingClientRect()
    const t = tile.getBoundingClientRect()
    const px = event.clientX - t.left
    const py = event.clientY - t.top
    setLoupe({
      src: img.currentSrc || img.src,
      x: event.clientX - g.left,
      y: event.clientY - g.top,
      style: innerStyle({ w: t.width, h: t.height }, px, py, S, D),
    })
  }

  return (
    <div ref={grid} className="l-grid" onPointerMove={onMove} onPointerLeave={() => setLoupe(null)}>
      {items.map((c) => (
        <Link key={c.slug} className="l-tile" to={`/cocktails/${c.slug}`}>
          <span className="l-tile-photo">
            <img src={c.photo} alt="" loading="lazy" decoding="async" />
          </span>
          <span className="l-tile-name">{c.ko}</span>
          <span className="l-tile-en">{c.en}</span>
        </Link>
      ))}
      {loupe && (
        <div className="l-orb l-loupe" style={{ width: D, height: D, left: loupe.x - D / 2, top: loupe.y - D / 2 }} aria-hidden="true">
          <div className="l-orb-view">
            <img src={loupe.src} alt="" style={loupe.style} />
          </div>
        </div>
      )}
    </div>
  )
}
