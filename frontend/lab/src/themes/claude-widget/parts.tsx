import { ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { totalSeconds, type Cocktail } from '../../data/cocktails'

/**
 * 굴러 바뀌는 숫자 — 자리마다 0~9 띠가 세로로 굴러 새 숫자에 멈춘다(R-001 R5).
 * 읽는 값은 화면 밖 글자 하나로만 둔다(띠 전체를 읽지 않게).
 */
export function Digits({ value, className = '' }: { value: number; className?: string }) {
  const text = String(value)
  return (
    <span className={`w-digits ${className}`}>
      <span className="k-sr">{text}</span>
      {[...text].map((ch, i) => (
        <span key={text.length - i} className="w-digit" aria-hidden="true">
          <span className="w-digit-reel" style={{ '--d': Number(ch) } as CSSProperties}>
            {'0123456789'.split('').map((d) => (
              <span key={d}>{d}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}

/** 화살촉 셋이 차례로 켜지며 "앞으로"를 말한다 (liquidglassdesign iOS 26 Buttons) */
export function Chevrons() {
  return (
    <span className="w-chevrons" aria-hidden="true">
      <ChevronRight size={16} />
      <ChevronRight size={16} />
      <ChevronRight size={16} />
    </span>
  )
}

/**
 * 사진이 녹아 이름띠가 된다 (liquidglassdesign Profile Cards · R-001 P3).
 * 띠 안에는 같은 사진의 복사본이 카드와 똑같은 크기로 아래에 맞춰 놓여 있고, 그 복사본만 변위 필터로 녹인다 —
 * 그래서 띠의 색은 언제나 그 자리 사진의 색이다. 올리거나 초점을 두면 띠가 차오르며 정보가 드러난다.
 */
export function MeltPhoto({ src, alt, children, className = '' }: { src: string; alt: string; children: ReactNode; className?: string }) {
  return (
    <span className={`w-melt ${className}`}>
      <img className="w-melt-photo" src={src} alt={alt} loading="lazy" decoding="async" />
      <span className="w-melt-band" aria-hidden="true">
        <img src={src} alt="" loading="lazy" decoding="async" />
      </span>
      <span className="w-melt-text">{children}</span>
    </span>
  )
}

const BARS = 44
/** 시연은 4배 빠르게 — 실제 앱은 1배 */
const DEMO_SPEED = 4

function clock(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * 레시피 플레이어 — Audio Player Card(사진 위 유리 카드 · 파형 · 앞뒤 버튼)를 칵테일 만들기에.
 * 파형 막대는 단계마다 묶이고, 막대 높이는 그 단계의 시간과 잔의 맛(도수감 · 쓴맛)에서 정해진다 — 잔마다 파형이 다르다.
 * 재생하면 재생 위치가 막대를 채우며 지나가고 지금 단계 문장이 바뀐다. 막대를 누르면 그 자리로 옮긴다.
 */
export function RecipePlayer({ c }: { c: Cocktail }) {
  const total = totalSeconds(c)
  const starts = c.steps.map((_, i) => c.steps.slice(0, i).reduce((sum, s) => sum + s.sec, 0))
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loaded, setLoaded] = useState(c.slug)
  const now = useRef(0)
  if (loaded !== c.slug) {
    setLoaded(c.slug)
    setT(0)
    setPlaying(false)
  }

  useEffect(() => {
    now.current = t
  }, [t])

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
  const seek = (sec: number) => {
    now.current = sec
    setT(sec)
  }
  const step = c.steps[current]
  const bars = Array.from({ length: BARS }, (_, b) => {
    const at = ((b + 0.5) / BARS) * total
    let si = 0
    starts.forEach((s, i) => {
      if (at >= s) si = i
    })
    const weight = Math.sqrt((c.steps[si]?.sec ?? 5) / 30)
    const wave = Math.abs(Math.sin(b * 1.7 + si * 2.3 + c.taste.bitter)) * 0.6 + Math.abs(Math.sin(b * 0.45 + c.taste.strength)) * 0.4
    return { at, step: si, h: 0.18 + 0.82 * Math.min(1, wave * (0.55 + weight * 0.6)) }
  })

  return (
    <div className="w-player">
      <div className="w-player-head">
        <img className="w-player-art" src={c.photo} alt="" />
        <span className="w-player-title">
          <span className="w-player-name">{c.ko}</span>
          <span className="w-player-sub">
            {c.en} · {c.era}
          </span>
        </span>
      </div>
      <p className="w-player-now" aria-live="polite">
        <span className="w-player-stepno">
          {current + 1}/{c.steps.length}
        </span>{' '}
        {step?.text}
      </p>
      <div className="w-wave">
        <span className="w-wave-bars" aria-hidden="true">
          {bars.map((bar, b) => (
            <span
              key={b}
              className="w-wave-bar"
              data-on={bar.at <= t || undefined}
              data-edge={b > 0 && bars[b - 1]?.step !== bar.step ? true : undefined}
              style={{ '--h': bar.h } as CSSProperties}
            />
          ))}
        </span>
        {/* 단계마다 투명한 칸 하나 — 누르면 그 단계 처음으로 */}
        {c.steps.map((s, i) => (
          <button
            key={s.text}
            type="button"
            className="w-wave-step"
            aria-label={`${i + 1}단계로: ${s.text}`}
            aria-current={i === current ? 'step' : undefined}
            style={{ '--from': (starts[i] ?? 0) / total, '--len': s.sec / total } as CSSProperties}
            onClick={() => seek(starts[i] ?? 0)}
          />
        ))}
      </div>
      <div className="w-player-time">
        <span>{clock(t)}</span>
        <span>시연 {DEMO_SPEED}배</span>
        <span>{clock(total)}</span>
      </div>
      <div className="w-player-controls">
        <button type="button" className="w-icon-btn" aria-label="이전 단계" onClick={() => seek(starts[Math.max(0, t - (starts[current] ?? 0) > 1 ? current : current - 1)] ?? 0)}>
          <SkipBack aria-hidden="true" size={20} />
        </button>
        <button
          type="button"
          className="w-icon-btn w-play"
          aria-label={playing ? '멈추기' : t >= total ? '처음부터 다시' : '따라 만들기'}
          onClick={() => {
            if (t >= total) seek(0)
            setPlaying((v) => !v)
          }}
        >
          {playing ? <Pause aria-hidden="true" size={22} /> : <Play aria-hidden="true" size={22} />}
        </button>
        <button type="button" className="w-icon-btn" aria-label="다음 단계" onClick={() => seek(starts[Math.min(c.steps.length - 1, current + 1)] ?? 0)}>
          <SkipForward aria-hidden="true" size={20} />
        </button>
      </div>
    </div>
  )
}
