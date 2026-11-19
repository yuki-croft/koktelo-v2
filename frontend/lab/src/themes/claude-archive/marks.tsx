import type { CSSProperties, ReactNode } from 'react'

/**
 * 펜 자국 — imweb Archive 템플릿의 손 동그라미 · 화살표 · 손글씨(R-001 P6, 트렌드 #5 · #6).
 * 모두 SVG 선 하나(pathLength=1)를 stroke-dashoffset 1 → 0으로 "그려" 나타낸다. 색은 토큰(--a-ink)만.
 * 같은 모양이 반복되면 기계 같아지므로 seed마다 기울기 · 늘임 · 끝 겹침이 조금씩 다르다.
 */

/** 한 바퀴 반 도는 고리 — 끝이 시작점을 지나쳐 겹친다 */
const LOOPS = [
  'M8 26 C4 9 50 2 92 9 C106 13 103 34 72 39 C40 44 6 39 4 27 C3 18 20 8 40 6',
  'M10 20 C14 6 64 3 96 12 C108 18 98 38 62 40 C30 42 2 34 6 20 C8 12 26 6 46 7',
  'M6 30 C2 12 44 1 88 6 C110 10 106 32 76 38 C44 45 10 42 5 28 C2 20 14 11 34 8',
]

export function Loop({
  on,
  seed = 0,
  delay = 0,
  className = '',
}: {
  on: boolean
  seed?: number
  delay?: number
  className?: string
}) {
  const d = LOOPS[Math.abs(seed) % LOOPS.length]
  return (
    <svg
      className={`a-loop ${className}`}
      viewBox="0 0 110 46"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-on={on || undefined}
      style={{ '--r': `${((seed * 37) % 7) - 3}deg`, '--delay': `${delay}ms` } as CSSProperties}
    >
      <path d={d} pathLength={1} />
    </svg>
  )
}

/** 휘어진 화살표 — 몸통을 먼저 긋고 촉을 나중에 */
export function Arrow({ className = '', flip = false, delay = 0 }: { className?: string; flip?: boolean; delay?: number }) {
  return (
    <svg
      className={`a-arrow ${className}`}
      viewBox="0 0 120 64"
      aria-hidden="true"
      data-flip={flip || undefined}
      style={{ '--delay': `${delay}ms` } as CSSProperties}
    >
      <path className="a-arrow-body" d="M4 58 C26 56 62 50 84 30 C94 21 100 14 108 8" pathLength={1} />
      <path className="a-arrow-head" d="M93 9 L108 8 L104 23" pathLength={1} />
    </svg>
  )
}

/** 지우는 줄 — 끝낸 단계 위에 손으로 긋는다 */
export function Strike({ on }: { on: boolean }) {
  return (
    <svg className="a-strike" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true" data-on={on || undefined}>
      <path d="M2 9 C34 4 70 11 108 6 C140 2 170 10 198 5" pathLength={1} />
    </svg>
  )
}

/** 밑줄 낙서 — 두 번 겹쳐 긋는다 */
export function Scribble({ delay = 0 }: { delay?: number }) {
  return (
    <svg className="a-scribble" viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true" style={{ '--delay': `${delay}ms` } as CSSProperties}>
      <path d="M3 7 C52 3 120 10 196 5 M14 12 C70 8 130 13 186 9" pathLength={1} />
    </svg>
  )
}

/** 손글씨 메모 — 글꼴은 그대로(의존성 없음), 기울기와 밑줄 낙서로 손맛을 낸다 */
export function Note({ children, tilt = -4, className = '', delay = 0 }: { children: ReactNode; tilt?: number; className?: string; delay?: number }) {
  return (
    <span className={`a-note ${className}`} style={{ '--tilt': `${tilt}deg`, '--delay': `${delay}ms` } as CSSProperties}>
      {children}
      <Scribble delay={delay + 260} />
    </span>
  )
}
