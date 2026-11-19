import { Check, Copy, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CRITERIA, EMPTY_EVAL, GRADES, STORAGE_KEY, hasContent, parseBook, setGrade, setNote, toMarkdown, type EvalBook } from '../../shared/evaluation'
import { STEPS } from '../../shared/guide'
import { NO_TWEAKS, RATIOS, tweakCss, type Measured, type QualityMode, type Scheme, type Tweaks } from '../../shared/protocol'
import { THEMES } from '../../themes/registry'
import { useDesign } from '../design'
import { Screen } from '../kit'
import { LAYOUT_OPTIONS, LAYOUT_PAGES, PAGE_LABEL, PAGE_PATH, layoutCode, layoutLabel, resolveLayout, type LayoutPage, type SiteLayout } from '../layout'
import { measure } from '../measure'
import { useSiteLayout } from '../usePageLayout'
import { useLabTheme, type LabTheme } from '../theme'

const AUTHOR: Record<LabTheme['author'], string> = { base: '기준', claude: 'Claude', gpt: 'GPT' }
const HAS_GPT = THEMES.some((t) => t.author === 'gpt')

/** 디자인을 바꾼 뒤 둘러볼 페이지 — 모든 페이지가 같은 디자인으로 바뀌었는지 보라고 */
const TOUR = [
  { to: '/', label: '홈' },
  { to: '/cocktails', label: '도감' },
  { to: '/cocktails/negroni', label: '상세' },
  { to: '/recommend', label: '추천' },
  { to: '/community', label: '커뮤니티' },
  { to: '/community/posts/1', label: '게시글' },
  { to: '/community/write', label: '글쓰기' },
  { to: '/me', label: '마이' },
  { to: '/login', label: '로그인' },
]

type NumKey = 'radius' | 'gap' | 'max'
const KNOBS: { key: NumKey; label: string; min: number; max: number; step: number; hint: string }[] = [
  { key: 'radius', label: '사진 모서리', min: 0, max: 40, step: 2, hint: '--k-radius-photo' },
  { key: 'gap', label: '구역 간격', min: 16, max: 200, step: 4, hint: '--k-gap' },
  { key: 'max', label: '본문 최대 폭', min: 640, max: 1600, step: 20, hint: '--k-max' },
]

function today(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function useCopy(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false)
  return [
    copied,
    (text) => {
      navigator.clipboard.writeText(text).then(
        () => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1600)
        },
        () => setCopied(false),
      )
    },
  ]
}

function Description({ theme }: { theme: LabTheme }) {
  return (
    <dl className="k-design-desc">
      <div>
        <dt>원리</dt>
        <dd>{theme.origin}</dd>
      </div>
      <div>
        <dt>구조 — 무엇이 바뀌나</dt>
        <dd>{theme.structure}</dd>
      </div>
      <div>
        <dt>리퀴드 글래스</dt>
        <dd>{theme.glass}</dd>
      </div>
      <div>
        <dt>덜어낸 것</dt>
        <dd>{theme.removed}</dd>
      </div>
      <div>
        <dt>실패 조건 — 이렇게 보이면 탈락</dt>
        <dd>{theme.risk}</dd>
      </div>
    </dl>
  )
}

/**
 * 방금 고른 디자인 — 디자인이 바뀌면 골격(Shell)이 바뀌어 이 페이지가 새로 그려지므로,
 * 알림과 포커스를 이어 주려고 컴포넌트 밖에 잠깐 둔다.
 */
let justPicked: string | null = null

/**
 * 사이트 구조 표 — 골격(내비) + 페이지마다 어떤 구조인가. 구조는 디자인 후보의 내용이다.
 * 홈 · 상세는 후보가 화면을 통째로 새로 짤 수 있고, 나머지는 구조 선택지 중 하나.
 */
function StructureTable({ theme, layout, trying }: { theme: LabTheme; layout: SiteLayout; trying: Partial<SiteLayout> }) {
  const own = (key: 'home' | 'detail') => (theme.screens?.[key] ? '이 디자인 전용으로 새로 짠 화면' : '기본 화면을 이 디자인 CSS로')
  const rows: { area: string; how: string; to?: string; note?: string }[] = [
    { area: '골격 · 내비', how: theme.nav },
    { area: '홈', how: own('home'), to: '/' },
    { area: '상세', how: own('detail'), to: '/cocktails/negroni' },
    ...LAYOUT_PAGES.map((page) => {
      const option = LAYOUT_OPTIONS[page].find((o) => o.key === layout[page])
      return {
        area: PAGE_LABEL[page],
        how: `${option?.label ?? layout[page]} — ${option?.hint ?? ''}`,
        to: PAGE_PATH[page],
        note: trying[page] !== undefined ? '바꿔 보는 중' : undefined,
      }
    }),
  ]
  return (
    <table className="k-design-structure-table">
      <caption className="k-sr">{theme.name}의 사이트 구조</caption>
      <thead>
        <tr>
          <th scope="col">자리</th>
          <th scope="col">구조</th>
          <th scope="col">
            <span className="k-sr">보기</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.area}>
            <th scope="row">{r.area}</th>
            <td>
              {r.how}
              {r.note && <span className="k-design-trying">{r.note}</span>}
            </td>
            <td>
              {r.to && (
                <Link className="k-more" to={r.to}>
                  보기
                </Link>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** 디자인 고르기 목록의 구조 요약 한 줄 */
function structureSummary(t: LabTheme): string {
  const l = resolveLayout(t.layout, {})
  const pages = LAYOUT_PAGES.map((p) => `${PAGE_LABEL[p]} ${layoutLabel(p, l[p])}`)
  const own = (['home', 'detail'] as const).filter((k) => t.screens?.[k]).map((k) => (k === 'home' ? '홈' : '상세'))
  return [own.length ? `${own.join(' · ')} 전용 화면` : '홈 · 상세 기본 화면', ...pages].join(' · ')
}

/** ① 디자인 고르기 — 이 페이지의 주인공 */
function Picker() {
  const { state, change } = useDesign()
  const [picked] = useState(() => justPicked)
  const currentButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    justPicked = null
    // 누른 버튼이 새 골격으로 바뀌며 사라졌으니 같은 자리(지금 디자인 버튼)로 포커스를 옮긴다
    if (picked) currentButton.current?.focus({ preventScroll: true })
  }, [picked])
  return (
    <section className="k-section k-design-pick" aria-labelledby="k-design-pick">
      <header className="k-section-head">
        <span className="k-section-no">01</span>
        <h2 id="k-design-pick" className="k-section-title">
          디자인 고르기
        </h2>
        <p className="k-section-sub">
          디자인 하나 = 골격(내비 위치) + 페이지마다의 구조 + 테마 · 요소. 고르면 이 사이트의 모든 페이지가 바로 그 디자인으로 바뀝니다.
        </p>
      </header>
      <ol className="k-design-list">
        {THEMES.map((t, i) => {
          const on = t.id === state.theme
          return (
            <li key={t.id} className="k-design-item" aria-current={on || undefined} data-author={t.author}>
              <span className="k-design-no">{String(i + 1).padStart(2, '0')}</span>
              <span className="k-design-main">
                <span className="k-design-name">
                  {t.name} <span className="k-design-author">{AUTHOR[t.author]}</span>
                </span>
                <span className="k-design-origin">{t.origin}</span>
                <span className="k-design-structure">
                  <strong>골격</strong> {t.nav}
                </span>
                <span className="k-design-structure">
                  <strong>페이지</strong> {structureSummary(t)}
                </span>
              </span>
              <button
                ref={on ? currentButton : undefined}
                type="button"
                className="k-btn"
                data-tone={on ? 'quiet' : 'primary'}
                aria-pressed={on}
                onClick={() => {
                  justPicked = t.id
                  // 구조는 디자인의 내용이다 — 다른 디자인을 고르면 바꿔 보던 구조는 버리고 그 디자인의 구조로
                  change({ theme: t.id, layout: {} })
                }}
              >
                {on ? '지금 디자인' : '이 디자인으로'}
              </button>
            </li>
          )
        })}
        {!HAS_GPT && (
          <li className="k-design-item k-design-item--pending" data-author="gpt">
            <span className="k-design-no">··</span>
            <span className="k-design-main">
              <span className="k-design-name">GPT 디자인 — 준비 중</span>
              <span className="k-design-origin">GPT가 같은 방식으로 만든 디자인이 여기에 붙습니다 (토론 D-013).</span>
            </span>
          </li>
        )}
      </ol>
      <p className="k-demo-note" role="status">
        {picked ? `${THEMES.find((t) => t.id === picked)?.name ?? ''}(으)로 바꿨습니다. 아래 페이지들을 둘러보세요.` : ''}
      </p>
      <nav className="k-design-tour" aria-label="둘러보기">
        <span className="k-dim">둘러보기</span>
        {TOUR.map((p) => (
          <Link key={p.to} to={p.to} className="k-btn" data-tone="quiet">
            {p.label}
          </Link>
        ))}
      </nav>
    </section>
  )
}

/** ② 구조 바꿔 보기 — 지금 디자인 위에서 페이지 구조만 바꿔 보고, 고른 구조를 디자인 index.ts로 */
function TryStructure({ theme }: { theme: LabTheme }) {
  const { state, change } = useDesign()
  const layout = useSiteLayout()
  const ownLayout = resolveLayout(theme.layout, {})
  const [copied, copy] = useCopy()
  const trying = Object.keys(state.layout).length > 0
  const code = layoutCode(layout)

  function pick(page: LayoutPage, key: string) {
    const next: Record<string, string> = { ...state.layout }
    if (key === ownLayout[page]) delete next[page]
    else next[page] = key
    change({ layout: next as Partial<SiteLayout> })
  }

  return (
    <section className="k-section" aria-labelledby="k-design-try">
      <header className="k-section-head">
        <span className="k-section-no">02</span>
        <h2 id="k-design-try" className="k-section-title">
          구조 바꿔 보기
        </h2>
        <p className="k-section-sub">
          {theme.name} 위에서 페이지 구조만 바꿔 봅니다. 사이트 전체에 바로 적용되고, 마음에 든 구조는 복사해 디자인의 index.ts(layout)에
          붙이면 그 디자인의 내용이 됩니다. 골격(내비)과 홈 · 상세는 디자인마다 새로 짠 화면이라 디자인을 골라서 바꿉니다.
        </p>
      </header>
      <ol className="k-design-eval">
        {LAYOUT_PAGES.map((page) => (
          <li key={page} className="k-design-eval-row">
            <span className="k-design-eval-label">
              <span>
                {PAGE_LABEL[page]}{' '}
                <Link className="k-more" to={PAGE_PATH[page]}>
                  보기
                </Link>
                <span className="k-design-eval-hint">{LAYOUT_OPTIONS[page].find((o) => o.key === layout[page])?.hint}</span>
              </span>
            </span>
            <span className="k-chips" role="group" aria-label={`${PAGE_LABEL[page]} 구조`}>
              {LAYOUT_OPTIONS[page].map((o) => (
                <button
                  key={o.key}
                  type="button"
                  className="k-chip"
                  aria-pressed={layout[page] === o.key}
                  title={o.hint}
                  onClick={() => pick(page, o.key)}
                >
                  {o.label}
                  {ownLayout[page] === o.key && <span className="k-design-own"> · 디자인 기본</span>}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ol>
      <pre className="k-design-code">{code}</pre>
      <div className="k-actions">
        <button type="button" className="k-btn" data-tone="quiet" disabled={!trying} onClick={() => change({ layout: {} })}>
          <RotateCcw aria-hidden="true" size={16} /> 디자인 구조로
        </button>
        <button type="button" className="k-btn" data-tone="quiet" onClick={() => copy(code)}>
          {copied ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
          {copied ? '복사됨' : '구조 복사 (index.ts)'}
        </button>
      </div>
    </section>
  )
}

/** ③ 보기 — 라이트/다크 · 품질 */
function View() {
  const { state, change } = useDesign()
  return (
    <section className="k-section" aria-labelledby="k-design-view">
      <header className="k-section-head">
        <span className="k-section-no">03</span>
        <h2 id="k-design-view" className="k-section-title">
          보기
        </h2>
        <p className="k-section-sub">모든 디자인은 라이트/다크 × 세 가지 품질에서 깨지지 않아야 합니다.</p>
      </header>
      <div className="k-design-row">
        <div className="k-segment" role="group" aria-label="라이트 · 다크">
          {(['light', 'dark'] as Scheme[]).map((scheme) => (
            <button key={scheme} type="button" aria-pressed={state.scheme === scheme} onClick={() => change({ scheme })}>
              {scheme === 'light' ? '라이트' : '다크'}
            </button>
          ))}
        </div>
        <div className="k-segment" role="group" aria-label="품질">
          {(['liquid', 'standard', 'lite'] as QualityMode[]).map((quality) => (
            <button key={quality} type="button" aria-pressed={state.quality === quality} onClick={() => change({ quality })}>
              {quality}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

/** ③ 값 조정 — 지금 디자인 위에서 공통 값만 바꿔 보기 */
function Adjust() {
  const { state, change } = useDesign()
  const [base, setBase] = useState<Measured | null>(null)
  const [copied, copy] = useCopy()
  const tweaks = state.tweaks
  const changed = Object.values(tweaks).some((v) => v !== null)
  const css = tweakCss(state.theme, tweaks)
  const set = (t: Tweaks) => change({ tweaks: t })

  // 디자인이 바뀌면(후보 CSS가 붙은 뒤) 그 디자인이 원래 쓰는 값을 다시 잰다
  useEffect(() => {
    const read = () => setBase(measure())
    const id = requestAnimationFrame(read)
    window.addEventListener('resize', read)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', read)
    }
  }, [state.theme])

  return (
    <section className="k-section" aria-labelledby="k-design-adjust">
      <header className="k-section-head">
        <span className="k-section-no">04</span>
        <h2 id="k-design-adjust" className="k-section-title">
          값 조정
        </h2>
        <p className="k-section-sub">
          지금 디자인 위에서 공통 값만 바꿔 봅니다. 모든 페이지에 적용되고, 고른 값은 디자인 CSS로 복사해 반영합니다.
        </p>
      </header>
      <div className="k-design-knobs">
        {KNOBS.map((k) => {
          const value = tweaks[k.key]
          const start = base?.[k.key]
          return (
            <label key={k.key} className="k-design-knob">
              <span className="k-field-label">
                {k.label} <code>{k.hint}</code>
              </span>
              <input
                type="range"
                min={k.min}
                max={k.max}
                step={k.step}
                value={value ?? start ?? k.min}
                onChange={(e) => set({ ...tweaks, [k.key]: Number(e.target.value) })}
              />
              <output data-changed={value !== null || undefined}>
                {value === null ? (start === undefined ? '디자인 값' : `${Math.round(start)}px`) : `${value}px`}
              </output>
            </label>
          )
        })}
        <div className="k-design-knob">
          <span className="k-field-label">
            사진 비율 <code>--k-photo-ratio</code>
          </span>
          <div className="k-chips" role="group" aria-label="사진 비율">
            <button type="button" className="k-chip" aria-pressed={tweaks.ratio === null} onClick={() => set({ ...tweaks, ratio: null })}>
              디자인 값{base ? ` ${base.ratio.replace(' / ', ':')}` : ''}
            </button>
            {RATIOS.map((r) => (
              <button key={r} type="button" className="k-chip" aria-pressed={tweaks.ratio === r} onClick={() => set({ ...tweaks, ratio: r })}>
                {r.replace(' / ', ':')}
              </button>
            ))}
          </div>
        </div>
      </div>
      <pre className="k-design-code">{css}</pre>
      <div className="k-actions">
        <button type="button" className="k-btn" data-tone="quiet" disabled={!changed} onClick={() => set(NO_TWEAKS)}>
          <RotateCcw aria-hidden="true" size={16} /> 디자인 값으로
        </button>
        <button type="button" className="k-btn" data-tone="quiet" disabled={!changed} onClick={() => copy(css)}>
          {copied ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
          {copied ? '복사됨' : '디자인 CSS로 복사'}
        </button>
      </div>
    </section>
  )
}

function loadBook(): EvalBook {
  try {
    return parseBook(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return {}
  }
}

/** ④ 평가 — 사용자가 D-013 기준으로 표시하고 토론에 붙인다 */
function Evaluate({ theme }: { theme: LabTheme }) {
  const [book, setBook] = useState<EvalBook>(loadBook)
  const [copied, copy] = useCopy()
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(book))
    } catch {
      // 저장이 막혀도 이 화면 안에서는 계속 쓴다
    }
  }, [book])
  const e = book[theme.id] ?? EMPTY_EVAL
  const markdown = toMarkdown(book, THEMES, today())
  const any = THEMES.some((t) => hasContent(book[t.id]))

  return (
    <section className="k-section" aria-labelledby="k-design-eval">
      <header className="k-section-head">
        <span className="k-section-no">05</span>
        <h2 id="k-design-eval" className="k-section-title">
          평가 — {theme.name}
        </h2>
        <p className="k-section-sub">
          둘러본 뒤 기준마다 표시하세요(한 번 더 누르면 지워짐). 이 브라우저에 남고, 복사한 표를 토론 D-013에 붙이면 결정 근거가 됩니다.
        </p>
      </header>
      <ol className="k-design-eval">
        {CRITERIA.map((c) => (
          <li key={c.no} className="k-design-eval-row">
            <span className="k-design-eval-label">
              <span className="k-design-no">{c.no}</span>
              <span>
                {c.label}
                <span className="k-design-eval-hint">{c.hint}</span>
              </span>
            </span>
            <span className="k-segment" role="group" aria-label={`${theme.name} · ${c.label}`}>
              {GRADES.map((g) => (
                <button key={g} type="button" aria-pressed={e.grades[c.no] === g} onClick={() => setBook((b) => setGrade(b, theme.id, c.no, g))}>
                  {g}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ol>
      <label className="k-field">
        <span className="k-field-label">메모 — 무엇이 좋고 무엇이 걸리는지, 살릴 부분</span>
        <textarea
          rows={4}
          value={e.note}
          maxLength={2000}
          onChange={(ev) => {
            const note = ev.target.value
            setBook((b) => setNote(b, theme.id, note))
          }}
        />
      </label>
      <details className="k-design-more">
        <summary>토론에 붙일 표 보기 (평가한 디자인 모두)</summary>
        <pre className="k-design-code">{markdown}</pre>
      </details>
      <div className="k-actions">
        <button type="button" className="k-btn" data-tone="quiet" disabled={!any} onClick={() => copy(markdown)}>
          {copied ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
          {copied ? '복사됨' : '토론에 붙일 표 복사'}
        </button>
      </div>
    </section>
  )
}

/** ⑤ 새 디자인 만들기 — Claude · GPT 공통 지침 */
function Guide() {
  return (
    <section className="k-section" aria-labelledby="k-design-guide">
      <header className="k-section-head">
        <span className="k-section-no">06</span>
        <h2 id="k-design-guide" className="k-section-title">
          새 디자인 만들기
        </h2>
        <p className="k-section-sub">
          값 조정으로는 구조가 바뀌지 않습니다. 내비 위치 · 화면 배치를 바꾸려면 새 디자인을 만듭니다 (Claude · GPT 공통, frontend/lab/README.md).
        </p>
      </header>
      <ol className="k-design-steps">
        {STEPS.map((s) => (
          <li key={s.title}>
            <span className="k-design-step-title">{s.title}</span>
            <span className="k-design-step-body">{s.body}</span>
            {s.code && <pre className="k-design-code">{s.code}</pre>}
          </li>
        ))}
      </ol>
    </section>
  )
}

/**
 * 디자인 페이지 — 이 사이트가 디자인 실험장이라는 것을 보여 주는 페이지.
 * 여기서 디자인 패턴(후보)을 고르면 사이트 전체가 바뀐다. 이 페이지도 지금 디자인으로 그려진다.
 */
export function DesignScreen() {
  const theme = useLabTheme()
  const { state, inFrame } = useDesign()
  const siteLayout = useSiteLayout()
  const other = THEMES.find((t) => t.id !== state.theme)?.id ?? state.theme
  return (
    <Screen name="design">
      <header className="k-page-head k-design-head">
        <p className="k-eyebrow">디자인 실험</p>
        <h1 className="k-page-title">이 사이트는 디자인 실험장입니다</h1>
        <p className="k-page-sub">
          아래에서 디자인을 고르면 홈부터 로그인까지 모든 페이지의 구조(내비 위치 · 페이지 배치) · 테마 · 요소가 한 번에 바뀝니다. 고른 디자인은 다음에 와도 그대로입니다.
        </p>
      </header>

      <section className="k-section k-design-now" aria-labelledby="k-design-now">
        <header className="k-section-head">
          <span className="k-section-no">00</span>
          <h2 id="k-design-now" className="k-section-title">
            지금 디자인 — {theme.name} <span className="k-design-author">{AUTHOR[theme.author]}</span>
          </h2>
        </header>
        <Description theme={theme} />
        <h3 className="k-design-subtitle">사이트 구조</h3>
        <StructureTable theme={theme} layout={siteLayout} trying={state.layout} />
      </section>

      <Picker />
      <TryStructure theme={theme} />
      <View />
      <Adjust />
      <Evaluate theme={theme} />
      <Guide />

      {!inFrame && (
        <section className="k-section" aria-labelledby="k-design-compare">
          <header className="k-section-head">
            <span className="k-section-no">07</span>
            <h2 id="k-design-compare" className="k-section-title">
              두 디자인 나란히 보기
            </h2>
            <p className="k-section-sub">같은 페이지를 두 디자인으로 나란히, 폭(390 · 768 · 1280)을 바꿔 가며 비교하는 도구입니다.</p>
          </header>
          <div className="k-actions">
            <a className="k-btn" data-tone="quiet" href={`compare.html?t=${state.theme}&t2=${other}&mode=pair&w=390&scheme=${state.scheme}&q=${state.quality}`}>
              나란히 비교 도구 열기
            </a>
          </div>
        </section>
      )}
    </Screen>
  )
}
