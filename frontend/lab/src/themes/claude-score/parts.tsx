import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Glass } from '@ds/glass/Glass'
import { shares, totalSeconds, type Cocktail, type Step } from '../../data/cocktails'

type MarkKind = 'ice' | 'pour' | 'stir' | 'shake' | 'twist'

function markFor(text: string): MarkKind {
  if (text.includes('흔든')) return 'shake'
  if (text.includes('젓')) return 'stir'
  if (text.includes('얼음') && !text.includes('붓')) return 'ice'
  if (text.includes('붓') || text.includes('채우') || text.includes('따른')) return 'pour'
  return 'twist'
}

/** 그래픽 악보 기호 — 동작마다 다른 모양 (선 색 = 글자색) */
export function Mark({ text }: { text: string }) {
  const kind = markFor(text)
  if (kind === 'ice')
    return (
      <svg viewBox="0 0 40 20" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <rect x="12" y="3" width="14" height="14" rx="2" />
      </svg>
    )
  if (kind === 'pour')
    return (
      <svg viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 6 H120 M0 10 H120 M0 14 H120" />
      </svg>
    )
  if (kind === 'stir')
    return (
      <svg viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 10 Q7.5 0 15 10 T30 10 T45 10 T60 10 T75 10 T90 10 T105 10 T120 10 T135 10 T150 10 T165 10 T180 10 T195 10 T210 10 T225 10 T240 10" />
      </svg>
    )
  if (kind === 'shake')
    return (
      <svg viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 16 L6 4 L12 16 L18 4 L24 16 L30 4 L36 16 L42 4 L48 16 L54 4 L60 16 L66 4 L72 16 L78 4 L84 16 L90 4 L96 16 L102 4 L108 16 L114 4 L120 16" />
      </svg>
    )
  return (
    <svg viewBox="0 0 40 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 16 L10 4 L18 16 L26 4 L34 16" />
    </svg>
  )
}

/** 재료 편성 — 비율만큼의 칸, 칸 사이는 마디선. 색 면 없이 선으로만 */
export function Lane({ c }: { c: Cocktail }) {
  return (
    <span className="s-lane" aria-hidden="true">
      {shares(c).map((s) => (
        <span key={s.name} className="s-lane-bar" style={{ flexGrow: s.share }}>
          <span className="s-lane-name">{s.name}</span>
        </span>
      ))}
    </span>
  )
}

function startsOf(steps: Step[]): number[] {
  return steps.map((_, i) => steps.slice(0, i).reduce((sum, s) => sum + s.sec, 0))
}

/** 시연은 실제 시간의 5배 빠르게 — 실제 앱은 1배 */
const DEMO_SPEED = 5

/** 레시피를 수행하는 악보 — 유리 재생 헤드가 마디를 지나가고 지금 단계 문장만 커진다 (D-012 C2) */
export function ScorePlayer({ c }: { c: Cocktail }) {
  const total = totalSeconds(c)
  const starts = startsOf(c.steps)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const now = useRef(0)

  function seek(value: number) {
    now.current = value
    setT(value)
  }

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (stamp: number) => {
      const next = Math.min(now.current + ((stamp - last) / 1000) * DEMO_SPEED, total)
      last = stamp
      now.current = next
      setT(next)
      if (next >= total) {
        setPlaying(false)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, total])

  let current = 0
  starts.forEach((s, i) => {
    if (t >= s) current = i
  })
  const done = t >= total

  return (
    <div className="s-player">
      <ol className="s-instructions">
        {c.steps.map((s, i) => (
          <li key={s.text} aria-current={!done && i === current ? 'step' : undefined}>
            <button type="button" className="s-instruction" onClick={() => seek(starts[i] ?? 0)}>
              <span className="s-instruction-no">{i + 1}</span>
              <span className="s-instruction-text">{s.text}</span>
              <span className="s-instruction-sec">{s.sec}″</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="s-staff" style={{ '--p': t / total } as CSSProperties}>
        <div className="s-staff-marks" aria-hidden="true">
          {c.steps.map((s, i) => (
            <span
              key={s.text}
              className="s-staff-seg"
              style={{ flexGrow: s.sec }}
              data-past={t >= (starts[i] ?? 0) + s.sec || undefined}
            >
              <Mark text={s.text} />
            </span>
          ))}
        </div>
        <Glass
          as="button"
          type="button"
          variant="control"
          className="s-playhead"
          aria-label={done ? '처음부터' : playing ? '멈춤' : '수행 시작'}
          onClick={() => {
            if (done) {
              seek(0)
              setPlaying(true)
            } else setPlaying((p) => !p)
          }}
        >
          {done ? <RotateCcw size={18} aria-hidden="true" /> : playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </Glass>
      </div>
      <p className="s-clock">
        {Math.floor(t)}″ / {total}″ <span>시연 ×{DEMO_SPEED}</span>
      </p>
    </div>
  )
}
