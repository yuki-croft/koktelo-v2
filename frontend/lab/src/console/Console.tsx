import { ClipboardCheck, Columns2, Info, Moon, SlidersHorizontal, Square, Sun, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  cycle,
  isLabMessage,
  normalizePath,
  readState,
  readTweaks,
  siteUrl,
  writeTweaks,
  type LabMessage,
  type Measured,
  type QualityMode,
  type Scheme,
  type SiteState,
  type Tweaks,
} from '../shared/protocol'
import { AdjustPanel } from './AdjustPanel'
import { EvalPanel } from './EvalPanel'
import { THEMES, THEME_IDS, findTheme } from '../themes/registry'
import type { LabTheme } from '../site/theme'

type Slot = 'a' | 'b'
type Width = '390' | '768' | '1280' | 'fit'
type Panel = 'info' | 'eval' | 'adjust'

const WIDTHS: { key: Width; label: string }[] = [
  { key: '390', label: '390' },
  { key: '768', label: '768' },
  { key: '1280', label: '1280' },
  { key: 'fit', label: '맞춤' },
]
const QUALITIES: QualityMode[] = ['liquid', 'standard', 'lite']
const PAGES = [
  { path: '/', label: '홈' },
  { path: '/cocktails', label: '도감' },
  { path: '/cocktails/negroni', label: '상세 · 네그로니' },
  { path: '/cocktails/mojito', label: '상세 · 모히토' },
  { path: '/recommend', label: '추천' },
  { path: '/community', label: '커뮤니티' },
  { path: '/community/posts/1', label: '게시글' },
  { path: '/community/write', label: '글쓰기' },
  { path: '/me', label: '마이' },
  { path: '/login', label: '로그인' },
]
const PANELS: { key: Panel; label: string; icon: ReactNode }[] = [
  { key: 'info', label: '설명', icon: <Info aria-hidden="true" size={16} /> },
  { key: 'eval', label: '평가', icon: <ClipboardCheck aria-hidden="true" size={16} /> },
  { key: 'adjust', label: '디자인 조정', icon: <SlidersHorizontal aria-hidden="true" size={16} /> },
]
const AUTHOR: Record<LabTheme['author'], string> = { base: '기준', claude: 'Claude', gpt: 'GPT' }
const HAS_GPT = THEMES.some((t) => t.author === 'gpt')
/** 이 폭보다 좁으면 패널이 무대 아래로 가고, 처음엔 닫혀 있다 */
const WIDE = 1000

function isPanel(value: string | null): value is Panel {
  return value === 'info' || value === 'eval' || value === 'adjust'
}

function initial() {
  const q = new URLSearchParams(window.location.search)
  const a = readState(window.location.search, THEME_IDS, { theme: 't' })
  const second = q.get('t2')
  const b = second !== null && THEME_IDS.includes(second) ? second : cycle(THEME_IDS, a.theme, 1)
  const w = q.get('w')
  const p = q.get('panel')
  // 예전 주소(adjust=on · info=off)도 그대로 열리게
  const panel: Panel | null = isPanel(p)
    ? p
    : p === 'off' || q.get('info') === 'off'
      ? null
      : q.get('adjust') === 'on'
        ? 'adjust'
        : window.innerWidth >= WIDE
          ? 'info'
          : null
  return {
    a: a.theme,
    b,
    scheme: a.scheme,
    quality: a.quality,
    pair: q.get('mode') === 'pair',
    width: (WIDTHS.some((x) => x.key === w) ? w : '390') as Width,
    path: normalizePath(q.get('path')),
    sync: q.get('sync') !== 'off',
    panel,
    tweaks: readTweaks(window.location.search) as Tweaks,
  }
}

/** 프레임 하나 — 처음 주소로만 띄우고, 이후 변경은 메시지로 보낸다(새로고침 없이 바뀌게) */
function Frame({
  slot,
  state,
  path,
  width,
  box,
  tweaked,
  onRef,
}: {
  slot: Slot
  state: SiteState
  path: string
  width: Width
  box: { w: number; h: number }
  tweaked: boolean
  onRef: (slot: Slot, frame: HTMLIFrameElement | null) => void
}) {
  const [src] = useState(() => siteUrl(state, slot, path))
  const target = width === 'fit' ? box.w : Number(width)
  const scale = target > 0 ? Math.min(1, box.w / target) : 1
  const theme = findTheme(state.theme)
  return (
    <figure className="c-frame" style={{ '--slot-w': `${box.w}px` } as CSSProperties}>
      <figcaption className="c-frame-cap">
        <span className="c-frame-slot">{slot.toUpperCase()}</span>
        <span className="c-frame-name">{theme.name}</span>
        <span className="c-dim">
          {AUTHOR[theme.author]} · {Math.round(target)}px{scale < 1 ? ` · ${Math.round(scale * 100)}%로 줄여 보는 중` : ''}
        </span>
        {tweaked && <span className="c-badge">디자인 조정 값 적용 중</span>}
      </figcaption>
      <div className="c-frame-box" style={{ width: target * scale, height: box.h }}>
        <iframe
          ref={(node) => onRef(slot, node)}
          title={`시험 사이트 ${slot.toUpperCase()} — ${theme.name}`}
          src={src}
          style={{ width: target, height: box.h / scale, transform: `scale(${scale})` }}
        />
      </div>
    </figure>
  )
}

function ThemeInfo({ theme, slot }: { theme: LabTheme; slot?: Slot }) {
  return (
    <article className="c-info-card">
      <h3 className="c-info-title">
        {slot && <span className="c-frame-slot">{slot.toUpperCase()}</span>}
        {theme.name} <span className="c-dim">{AUTHOR[theme.author]}</span>
      </h3>
      <dl className="c-info-list">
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
    </article>
  )
}

function ThemePicker({
  label,
  value,
  pending = false,
  onPick,
}: {
  label: string
  value: string
  /** GPT 후보가 아직 없다는 자리 표시 (첫 줄에만) */
  pending?: boolean
  onPick: (id: string) => void
}) {
  return (
    <div className="c-picker" role="group" aria-label={`후보 ${label}`}>
      <span className="c-picker-label">{label}</span>
      {THEMES.map((t, i) => (
        <button key={t.id} type="button" className="c-theme" aria-pressed={value === t.id} data-author={t.author} onClick={() => onPick(t.id)}>
          <span className="c-theme-key" aria-hidden={i >= 9 || undefined}>
            {i < 9 ? i + 1 : ''}
          </span>
          {t.name}
          <span className="c-theme-author">{AUTHOR[t.author]}</span>
        </button>
      ))}
      {pending && !HAS_GPT && (
        <span className="c-pending" data-author="gpt">
          GPT 후보 준비 중 — D-013
        </span>
      )}
    </div>
  )
}

export function Console() {
  const [s, setS] = useState(initial)
  const [measured, setMeasured] = useState<Partial<Record<Slot, Measured & { theme: string }>>>({})
  const frames = useRef<Record<Slot, HTMLIFrameElement | null>>({ a: null, b: null })
  const stage = useRef<HTMLDivElement>(null)
  const [stageBox, setStageBox] = useState({ w: 0, h: 0 })
  const latest = useRef(s)
  useEffect(() => {
    latest.current = s
  }, [s])

  const stateFor = useCallback(
    (slot: Slot): SiteState => ({ theme: slot === 'a' ? s.a : s.b, scheme: s.scheme, quality: s.quality }),
    [s.a, s.b, s.scheme, s.quality],
  )

  const post = useCallback((slot: Slot, message: LabMessage) => {
    frames.current[slot]?.contentWindow?.postMessage(message, window.location.origin)
  }, [])

  // 상태가 바뀌면 각 프레임에 보낸다 (프레임은 새로고침하지 않는다)
  useEffect(() => {
    post('a', { type: 'lab:state', state: stateFor('a') })
    post('b', { type: 'lab:state', state: stateFor('b') })
  }, [post, stateFor])

  // 디자인 조정 값은 두 프레임에 똑같이
  useEffect(() => {
    post('a', { type: 'lab:tweak', tweaks: s.tweaks })
    post('b', { type: 'lab:tweak', tweaks: s.tweaks })
  }, [post, s.tweaks])

  // 콘솔 자신도 같은 라이트/다크 · 주소에 상태를 남겨 그대로 공유할 수 있게
  useEffect(() => {
    document.documentElement.dataset.theme = s.scheme
    const q = new URLSearchParams({ t: s.a, scheme: s.scheme, q: s.quality, w: s.width, path: s.path })
    if (s.pair) {
      q.set('mode', 'pair')
      q.set('t2', s.b)
      if (!s.sync) q.set('sync', 'off')
    }
    q.set('panel', s.panel ?? 'off')
    writeTweaks(q, s.tweaks)
    window.history.replaceState(null, '', `?${q.toString()}`)
  }, [s])

  // 프레임이 경로 · 후보 값을 알려 온다
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || !isLabMessage(event.data)) return
      const message = event.data
      if (message.type === 'lab:measure') {
        const slot: Slot = message.frame === 'b' ? 'b' : 'a'
        setMeasured((prev) => ({ ...prev, [slot]: { ...message.values, theme: message.theme } }))
        return
      }
      if (message.type !== 'lab:route') return
      // 프레임이 막 떴을 수도 있으니(처음 경로 보고) 지금 상태를 다시 보낸다 — 같으면 사이트가 무시한다
      const now = latest.current
      const from: Slot = message.frame === 'b' ? 'b' : 'a'
      frames.current[from]?.contentWindow?.postMessage(
        { type: 'lab:state', state: { theme: from === 'a' ? now.a : now.b, scheme: now.scheme, quality: now.quality } },
        window.location.origin,
      )
      frames.current[from]?.contentWindow?.postMessage({ type: 'lab:tweak', tweaks: now.tweaks }, window.location.origin)
      setS((prev) => {
        if (prev.path === message.path) return prev
        if (prev.pair && prev.sync) {
          const other: Slot = message.frame === 'a' ? 'b' : 'a'
          frames.current[other]?.contentWindow?.postMessage({ type: 'lab:navigate', path: message.path }, window.location.origin)
        }
        return { ...prev, path: message.path }
      })
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // 키보드: ← → 후보 넘기기, 1~9 바로 고르기 (입력 칸에서는 무시)
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const el = event.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const step = event.key === 'ArrowRight' ? 1 : -1
        setS((prev) => ({ ...prev, a: cycle(THEME_IDS, prev.a, step) }))
      } else if (/^[1-9]$/.test(event.key)) {
        const id = THEME_IDS[Number(event.key) - 1]
        if (id) setS((prev) => ({ ...prev, a: id }))
      } else if (event.key === 'Escape') {
        setS((prev) => (prev.panel ? { ...prev, panel: null } : prev))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // 무대 크기 — 처음엔 바로 재고(관찰자가 늦게 불려도 프레임이 뜨게), 이후 바뀔 때마다
  useLayoutEffect(() => {
    const node = stage.current
    if (!node) return
    const read = (w: number, h: number) => setStageBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }))
    const style = getComputedStyle(node)
    const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
    read(node.clientWidth - padX, node.clientHeight - padY)
    const observer = new ResizeObserver(([entry]) => {
      if (entry) read(entry.contentRect.width, entry.contentRect.height)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const onRef = useCallback((slot: Slot, frame: HTMLIFrameElement | null) => {
    frames.current[slot] = frame
  }, [])

  function go(path: string) {
    setS((prev) => ({ ...prev, path }))
    post('a', { type: 'lab:navigate', path })
    post('b', { type: 'lab:navigate', path })
  }

  function toggle(panel: Panel) {
    setS((p) => ({ ...p, panel: p.panel === panel ? null : panel }))
  }

  const count = s.pair ? 2 : 1
  const gap = 20
  const slotBox = { w: Math.max(0, (stageBox.w - gap * (count - 1)) / count), h: Math.max(0, stageBox.h - 28) }
  const themeA = findTheme(s.a)
  const themeB = findTheme(s.b)
  const mA = measured.a?.theme === s.a ? measured.a : undefined
  const open = PANELS.find((p) => p.key === s.panel)
  const tweaked = Object.values(s.tweaks).some((v) => v !== null)

  return (
    <div className="c-app" data-panel={s.panel ?? undefined}>
      <header className="c-bar">
        <div className="c-bar-row">
          <h1 className="c-title">
            <a className="c-back" href={`index.html#/design`}>
              ← 디자인 실험 사이트
            </a>{' '}
            나란히 비교{' '}
            <span className="c-dim">
              디자인 {THEMES.length}개 · 두 디자인을 같은 페이지 · 폭으로 · ← → 넘기기 · 1~9 고르기
            </span>
          </h1>
          <div className="c-controls">
            <div className="c-seg" role="group" aria-label="보기">
              <button type="button" aria-pressed={!s.pair} onClick={() => setS((p) => ({ ...p, pair: false }))}>
                <Square aria-hidden="true" size={16} /> 하나
              </button>
              <button type="button" aria-pressed={s.pair} onClick={() => setS((p) => ({ ...p, pair: true }))}>
                <Columns2 aria-hidden="true" size={16} /> 나란히
              </button>
            </div>
            <div className="c-seg" role="group" aria-label="화면 폭">
              {WIDTHS.map((w) => (
                <button key={w.key} type="button" aria-pressed={s.width === w.key} onClick={() => setS((p) => ({ ...p, width: w.key }))}>
                  {w.label}
                </button>
              ))}
            </div>
            <div className="c-seg" role="group" aria-label="라이트 · 다크">
              {(['light', 'dark'] as Scheme[]).map((scheme) => (
                <button key={scheme} type="button" aria-pressed={s.scheme === scheme} onClick={() => setS((p) => ({ ...p, scheme }))}>
                  {scheme === 'light' ? <Sun aria-hidden="true" size={16} /> : <Moon aria-hidden="true" size={16} />}
                  <span className="c-sr">{scheme === 'light' ? '라이트' : '다크'}</span>
                </button>
              ))}
            </div>
            <div className="c-seg" role="group" aria-label="품질 모드">
              {QUALITIES.map((quality) => (
                <button key={quality} type="button" aria-pressed={s.quality === quality} onClick={() => setS((p) => ({ ...p, quality }))}>
                  {quality}
                </button>
              ))}
            </div>
            <label className="c-select">
              <span className="c-sr">페이지</span>
              <select value={PAGES.some((p) => p.path === s.path) ? s.path : ''} onChange={(e) => go(e.target.value)}>
                {!PAGES.some((p) => p.path === s.path) && <option value="">{s.path}</option>}
                {PAGES.map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            {s.pair && (
              <label className="c-check">
                <input type="checkbox" checked={s.sync} onChange={(e) => setS((p) => ({ ...p, sync: e.target.checked }))} />
                같은 페이지 따라가기
              </label>
            )}
            <div className="c-panels" role="group" aria-label="패널">
              {PANELS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className="c-panel-btn"
                  data-key={p.key}
                  aria-pressed={s.panel === p.key}
                  aria-controls="c-side"
                  onClick={() => toggle(p.key)}
                >
                  {p.icon} {p.label}
                  {p.key === 'adjust' && tweaked && <span className="c-badge">값 바뀜</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
        <ThemePicker label={s.pair ? 'A' : '후보'} value={s.a} pending onPick={(id) => setS((p) => ({ ...p, a: id }))} />
        {s.pair && <ThemePicker label="B" value={s.b} onPick={(id) => setS((p) => ({ ...p, b: id }))} />}
      </header>
      <main className="c-main">
        <div ref={stage} className="c-stage" style={{ gap }}>
          {stageBox.w > 0 && (
            <>
              <Frame slot="a" state={stateFor('a')} path={s.path} width={s.width} box={slotBox} tweaked={tweaked} onRef={onRef} />
              {s.pair && <Frame slot="b" state={stateFor('b')} path={s.path} width={s.width} box={slotBox} tweaked={tweaked} onRef={onRef} />}
            </>
          )}
        </div>
        {open && (
          <aside id="c-side" className="c-side" aria-label={open.label}>
            <div className="c-side-head">
              <h2 className="c-side-title">
                {open.icon} {open.label}
              </h2>
              <button type="button" className="c-icon-btn" aria-label={`${open.label} 닫기 (Esc)`} onClick={() => setS((p) => ({ ...p, panel: null }))}>
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            <div className="c-side-body">
              {open.key === 'info' && (
                <div className="c-info">
                  <ThemeInfo theme={themeA} slot={s.pair ? 'a' : undefined} />
                  {s.pair && <ThemeInfo theme={themeB} slot="b" />}
                  <p className="c-dim">후보 표 · 토론 · 근거는 docs/collab/debates/D-013-whole-site-comparison.md</p>
                </div>
              )}
              {open.key === 'eval' && <EvalPanel shown={s.pair && s.b !== s.a ? [themeA, themeB] : [themeA]} all={THEMES} />}
              {open.key === 'adjust' && (
                <AdjustPanel
                  theme={themeA}
                  tweaks={s.tweaks}
                  measured={mA}
                  pair={s.pair}
                  onChange={(tweaks) => setS((p) => ({ ...p, tweaks }))}
                />
              )}
            </div>
          </aside>
        )}
      </main>
    </div>
  )
}
