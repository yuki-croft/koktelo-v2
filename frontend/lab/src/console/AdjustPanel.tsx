import { Check, Copy, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { NO_TWEAKS, RATIOS, tweakCss, type Measured, type Tweaks } from '../shared/protocol'
import type { LabTheme } from '../site/theme'
import { STEPS } from '../shared/guide'

type NumKey = 'radius' | 'gap' | 'max'

const KNOBS: { key: NumKey; label: string; min: number; max: number; step: number; start: number; hint: string }[] = [
  { key: 'radius', label: '사진 모서리', min: 0, max: 40, step: 2, start: 16, hint: '--k-radius-photo' },
  { key: 'gap', label: '구역 간격', min: 16, max: 200, step: 4, start: 88, hint: '--k-gap' },
  { key: 'max', label: '본문 최대 폭', min: 640, max: 1600, step: 20, start: 1200, hint: '--k-max' },
]

/**
 * 디자인 조정 — ① 지금 보는 후보 위에서 공통 값만 바꿔 보고(저장 안 됨) ② 고른 값을 CSS로 복사하고
 * ③ 새 구조 후보를 만드는 지침을 본다. 구조 자체는 손잡이로 바꿀 수 없다 — 새 후보로 만든다.
 */
export function AdjustPanel({
  theme,
  tweaks,
  measured,
  pair,
  onChange,
}: {
  theme: LabTheme
  tweaks: Tweaks
  /** A칸 후보가 원래 쓰는 값 (사이트가 재서 알려 준다, 아직 모르면 undefined) */
  measured: Measured | undefined
  pair: boolean
  onChange: (tweaks: Tweaks) => void
}) {
  const [copied, setCopied] = useState(false)
  const css = tweakCss(theme.id, tweaks)
  const changed = Object.values(tweaks).some((v) => v !== null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(css)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section id="c-adjust" className="c-adjust" aria-label="디자인 조정">
      <div className="c-adjust-col">
        <h3 className="c-adjust-title">
          값 바꿔 보기{' '}
          <span className="c-dim">
            {pair ? '두 칸 모두에 적용 · 복사는 A칸 후보 기준' : `${theme.name} 위에서`} · 저장되지 않음
          </span>
        </h3>
        {KNOBS.map((k) => {
          const value = tweaks[k.key]
          const base = measured?.[k.key]
          return (
            <label key={k.key} className="c-knob">
              <span className="c-knob-label">
                {k.label} <code>{k.hint}</code>
              </span>
              <input
                type="range"
                min={k.min}
                max={k.max}
                step={k.step}
                value={value ?? base ?? k.start}
                onChange={(e) => onChange({ ...tweaks, [k.key]: Number(e.target.value) })}
              />
              <output className="c-knob-value" data-changed={value !== null || undefined}>
                {value === null ? (base === undefined ? '후보 값' : `${Math.round(base)}px`) : `${value}px`}
              </output>
            </label>
          )
        })}
        <div className="c-knob">
          <span className="c-knob-label">
            사진 비율 <code>--k-photo-ratio</code>
          </span>
          <div className="c-seg" role="group" aria-label="사진 비율">
            <button type="button" aria-pressed={tweaks.ratio === null} onClick={() => onChange({ ...tweaks, ratio: null })}>
              후보 값{measured ? ` ${measured.ratio.replace(' / ', ':')}` : ''}
            </button>
            {RATIOS.map((r) => (
              <button key={r} type="button" aria-pressed={tweaks.ratio === r} onClick={() => onChange({ ...tweaks, ratio: r })}>
                {r.replace(' / ', ':')}
              </button>
            ))}
          </div>
        </div>
        <div className="c-adjust-actions">
          <button type="button" className="c-link" disabled={!changed} onClick={() => onChange(NO_TWEAKS)}>
            <RotateCcw aria-hidden="true" size={14} /> 후보 값으로
          </button>
        </div>
        <div className="c-code">
          <pre>{css}</pre>
          <button type="button" className="c-link" disabled={!changed} onClick={copy}>
            {copied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={14} />}
            {copied ? '복사됨' : pair ? 'A칸 후보 CSS로 복사' : '후보 CSS로 복사'}
          </button>
        </div>
        <p className="c-dim">
          손잡이는 기본 화면이 쓰는 값만 바꾼다. 가운데 숫자는 지금 후보가 원래 쓰는 값이다. 내비 위치 · 화면 배치 같은 <strong>구조</strong>는 아래 순서대로 새 후보를 만든다.
        </p>
      </div>
      <div className="c-adjust-col">
        <h3 className="c-adjust-title">
          새 구조 후보 만들기 <span className="c-dim">Claude · GPT 공통 지침 — frontend/lab/README.md</span>
        </h3>
        <ol className="c-steps">
          {STEPS.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span>{step.body}</span>
              {step.code && <pre className="c-code-inline">{step.code}</pre>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
