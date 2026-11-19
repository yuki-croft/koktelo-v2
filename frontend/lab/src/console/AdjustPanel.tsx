import { Check, Copy, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { NO_TWEAKS, RATIOS, tweakCss, type Measured, type Tweaks } from '../shared/protocol'
import type { LabTheme } from '../site/theme'

type NumKey = 'radius' | 'gap' | 'max'

const KNOBS: { key: NumKey; label: string; min: number; max: number; step: number; start: number; hint: string }[] = [
  { key: 'radius', label: '사진 모서리', min: 0, max: 40, step: 2, start: 16, hint: '--k-radius-photo' },
  { key: 'gap', label: '구역 간격', min: 16, max: 200, step: 4, start: 88, hint: '--k-gap' },
  { key: 'max', label: '본문 최대 폭', min: 640, max: 1600, step: 20, start: 1200, hint: '--k-max' },
]

/** 새 구조 후보를 만드는 순서 — frontend/lab/README.md와 같은 내용 (Claude · GPT 공통 지침) */
const STEPS: { title: string; body: string; code?: string }[] = [
  {
    title: '뼈대 만들기',
    body: '작성자 접두사(claude- · gpt-)를 붙인 id로 만든다. 폴더 · 등록이 한 번에 된다.',
    code: 'cd frontend\nnpm run lab:new -- gpt-이름 "후보 이름"',
  },
  {
    title: '골격(Shell.tsx)',
    body: '내비 위치 · 머리 · 바닥 · 본문 폭. 유리는 @ds/glass의 Glass · GlassNav로만 (backdrop-filter 직접 금지, 한 화면 유리 4 · 굴절 2).',
  },
  {
    title: '구조를 바꿀 화면',
    body: '화면 배치를 통째로 바꾸려면 index.ts의 screens에 컴포넌트를 넣는다(home · cocktails · detail · recommend · community · post · write · me · login). 안 넣은 화면은 기본 화면을 CSS로만 다시 그린다.',
  },
  {
    title: '값과 요소(theme.css)',
    body: '위 조정 값을 붙여 넣고, 기본 화면의 고정 클래스(k-*)를 다시 그린다. 모든 규칙은 :root[data-lab-theme=\'id\'] 블록 안에만. 토큰 색만 · 굵기 400/500 · 색 면/상자 금지.',
  },
  {
    title: '설명 다섯 칸(index.ts)',
    body: '원리 · 구조 · 리퀴드 글래스 · 덜어낸 것 · 실패 조건. 콘솔의 "설명"에 그대로 나온다.',
  },
  {
    title: '확인하고 토론에 올리기',
    body: 'npm run lint · typecheck · test, 390/1280 × 라이트/다크 × 3품질에서 넘침 · 44px 확인. D-013 후보 표에 한 줄 + 메시지(근거 등급). 커밋은 자기 경로만.',
  },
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
