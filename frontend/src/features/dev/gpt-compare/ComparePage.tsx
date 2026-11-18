import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowDown,
  ArrowRight,
  BookmarkPlus,
  Check,
  ChevronRight,
  Heart,
  Image,
  Moon,
  Play,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react'
import { GlassNav } from '../../../design-system/glass/GlassNav'
import { GlassLens } from '../../../design-system/glass/GlassLens'
import { LENS_FEEL } from '../../../design-system/glass/lensMotion'
import { useLensMotionMode, useLensMover } from '../../../design-system/glass/useLensMover'
import { QualityContext } from '../../../design-system/quality/QualityContext'
import { useMediaQuery } from '../../../design-system/theme/useMediaQuery'
import type { QualityPref } from '../../../shared/api'
import {
  CANDIDATES,
  chooseCandidate,
  readSelection,
  selectionSearch,
  type Candidate,
} from './selection'
import thinImage from '../../../../../output/imagegen/koktelo-elements-thin-glass.png'
import softImage from '../../../../../output/imagegen/koktelo-elements-soft-frost.png'
import solidImage from '../../../../../output/imagegen/koktelo-elements-solid-fluid.png'
import metalImage from '../../../../../output/imagegen/koktelo-elements-metal-clear.png'
import './compare.css'

const DESIGNS = {
  'thin-glass': {
    letter: 'A',
    name: '얇은 유리와 선',
    note: '가느다란 경계. 가볍고 정밀한 반응.',
    image: thinImage,
    tags: ['얇은 테두리', '짧은 누름', '선으로 강조'],
  },
  'soft-frost': {
    letter: 'B',
    name: '부드러운 서리와 빛',
    note: '은은한 빛. 부드럽게 눌리고 돌아오는 촉감.',
    image: softImage,
    tags: ['블루 · 크림', '둥근 모서리', '스프링 반응'],
  },
  'solid-fluid': {
    letter: 'C',
    name: '단단한 면과 유동 렌즈',
    note: '곧은 면 위에 움직이는, 작은 유리 한 조각.',
    image: solidImage,
    tags: ['각진 바탕', '유동 렌즈', '선명한 대비'],
  },
  'metal-clear': {
    letter: 'D',
    name: '금속과 맑은 유리',
    note: '절제된 금속 테두리. 또렷하게 느껴지는 깊이.',
    image: metalImage,
    tags: ['새틴 금속', '맑은 렌즈', '눌림 깊이'],
  },
} as const
const SECTIONS = ['재료', '만드는 법', '맛', '리뷰'] as const
const SECTION_COPY = [
  '테킬라 50ml · 라임즙 25ml · 오렌지 리큐어 20ml',
  '얼음과 재료를 셰이크한 뒤 차갑게 식힌 잔에 따르세요.',
  '선명한 산미와 소금 한 끗. 끝에는 가벼운 단맛.',
  '소금을 반만 두르니 취향에 맞게 마시기 좋았어요.',
]
type SaveState = 'idle' | 'saving' | 'saved' | 'error'

function ThemeSwitch({
  dark,
  onChange,
  refract,
  kind,
}: {
  dark: boolean
  onChange: () => void
  refract: boolean
  kind: Candidate
}) {
  const [thumb, setThumb] = useState<HTMLSpanElement | null>(null)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  const mover = useLensMover(
    thumb,
    displacement,
    kind === 'soft-frost' ? LENS_FEEL.vivid : LENS_FEEL.calm,
  )
  const mode = useLensMotionMode()
  useLayoutEffect(() => {
    mover?.moveTo({ x: dark ? 64 : 4, y: 4, width: 40, height: 40 }, mode)
  }, [mover, dark, mode])
  return (
    <button
      className="el-theme-switch"
      role="switch"
      aria-label="다크 테마"
      aria-checked={dark}
      onClick={onChange}
    >
      <Sun className="el-sun" size={20} aria-hidden />
      <Moon className="el-moon" size={20} aria-hidden />
      {refract ? (
        <GlassLens ref={setThumb} displacementRef={displacement} className="el-theme-thumb" />
      ) : (
        <span aria-hidden className="el-plain-thumb" data-on={dark} />
      )}
    </button>
  )
}

interface SamplesProps {
  kind: Candidate
  section: number
  setSection: (n: number) => void
  favorite: boolean
  toggleFavorite: () => void
  dark: boolean
  toggleDark: () => void
  saveState: SaveState
  save: () => void
  switchRefraction: boolean
  replaying: boolean
  openReference: () => void
}

function Samples(props: SamplesProps) {
  const {
    kind,
    section,
    setSection,
    favorite,
    toggleFavorite,
    dark,
    toggleDark,
    saveState,
    save,
    switchRefraction,
    replaying,
    openReference,
  } = props
  const design = DESIGNS[kind]
  const id = useId()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number
    if (event.key === 'ArrowRight') next = (index + 1) % 4
    else if (event.key === 'ArrowLeft') next = (index + 3) % 4
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = 3
    else return
    event.preventDefault()
    setSection(next)
    buttons.current[next]?.focus()
  }
  return (
    <article
      className="el-specimen"
      data-kind={kind}
      data-replay={replaying || undefined}
      aria-label={`${design.letter} ${design.name}`}
    >
      <header className="el-specimen-heading">
        <span className="el-letter">{design.letter}</span>
        <div>
          <h2>{design.name}</h2>
          <p>{design.note}</p>
        </div>
        <button
          className="el-reference"
          onClick={openReference}
          aria-label={`${design.letter} 원안 이미지 보기`}
        >
          <Image size={18} aria-hidden />
          <span>원안</span>
        </button>
      </header>
      <section className="el-nav-demo" aria-label="섹션 선택">
        <div className="el-sample-label">
          <span>01</span>
          <h3>선택을 따라가는 렌즈</h3>
        </div>
        <div className="el-optical-stage">
          <span className="el-stage-word" aria-hidden>
            MARGARITA
          </span>
          <GlassNav
            className="el-section-nav"
            role="tablist"
            aria-label={`${design.letter} 레시피 섹션`}
            activeKey={section}
          >
            {SECTIONS.map((label, n) => (
              <button
                key={label}
                ref={(el) => {
                  buttons.current[n] = el
                }}
                role="tab"
                id={`${id}-tab-${n}`}
                aria-selected={section === n}
                aria-current={section === n ? 'true' : undefined}
                aria-controls={`${id}-content`}
                tabIndex={section === n ? 0 : -1}
                onClick={() => setSection(n)}
                onKeyDown={(e) => move(e, n)}
              >
                {label}
              </button>
            ))}
          </GlassNav>
        </div>
        <div
          className="el-section-content"
          role="tabpanel"
          id={`${id}-content`}
          aria-labelledby={`${id}-tab-${section}`}
          tabIndex={0}
        >
          <span>{SECTIONS[section]}</span>
          <p>{SECTION_COPY[section]}</p>
        </div>
      </section>
      <div className="el-sample-pair">
        <section className="el-action-demo" aria-label="저장 버튼">
          <div className="el-sample-label">
            <span>02</span>
            <h3>누르고, 저장하기</h3>
          </div>
          <button
            className="el-save"
            data-state={saveState}
            disabled={saveState === 'saving'}
            aria-busy={saveState === 'saving'}
            onClick={save}
          >
            {saveState === 'saved' ? (
              <Check size={19} aria-hidden />
            ) : (
              <BookmarkPlus size={19} aria-hidden />
            )}
            <span>
              {saveState === 'saving'
                ? '저장 중'
                : saveState === 'saved'
                  ? '저장 완료'
                  : saveState === 'error'
                    ? '다시 저장'
                    : '레시피 저장'}
            </span>
            <ArrowRight size={18} aria-hidden />
          </button>
          <p
            className={`el-feedback ${saveState === 'error' ? 'el-error' : ''}`}
            role={saveState === 'error' ? 'alert' : undefined}
          >
            {saveState === 'saving'
              ? '마가리타를 보관하고 있어요.'
              : saveState === 'saved'
                ? '내 레시피에 저장했어요.'
                : saveState === 'error'
                  ? '저장하지 못했어요. 다시 시도해 주세요.'
                  : '실제처럼 대기와 완료를 확인하세요.'}
          </p>
        </section>
        <section aria-label="즐겨찾기">
          <div className="el-sample-label">
            <span>03</span>
            <h3>취향을 남기는 반응</h3>
          </div>
          <button className="el-favorite" aria-pressed={favorite} onClick={toggleFavorite}>
            <span className="el-heart">
              <Heart size={25} fill={favorite ? 'currentColor' : 'none'} aria-hidden />
            </span>
            <span>{favorite ? '저장됨' : '즐겨찾기'}</span>
          </button>
          <p className="el-feedback">
            {favorite ? '좋아하는 칵테일에 추가했어요.' : '하트를 눌러 변화를 느껴보세요.'}
          </p>
        </section>
      </div>
      <div className="el-sample-pair el-lower">
        <section aria-label="테마 스위치">
          <div className="el-sample-label">
            <span>04</span>
            <h3>빛을 바꾸는 손잡이</h3>
          </div>
          <div className="el-theme-line">
            <ThemeSwitch dark={dark} onChange={toggleDark} refract={switchRefraction} kind={kind} />
            <span>{dark ? '다크' : '라이트'}</span>
          </div>
        </section>
        <section aria-label="읽기와 신뢰 표시">
          <div className="el-sample-label">
            <span>05—06</span>
            <h3>조용하게 읽히는 정보</h3>
          </div>
          <div className="el-ingredient">
            <span>라임즙</span>
            <span>
              25<small>ml</small>
            </span>
          </div>
          <p className="el-provenance">
            <Check size={17} aria-hidden />
            전문가 검증
          </p>
        </section>
      </div>
      <footer className="el-material-tags">
        {design.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </footer>
    </article>
  )
}

export function ComparePage() {
  const [selection, setSelection] = useState(() => readSelection(window.location.search))
  const [dark, setDark] = useState(false)
  const [quality, setQuality] = useState<'liquid' | 'standard' | 'lite'>('liquid')
  const [quiet, setQuiet] = useState(false)
  const systemReduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const reduced = quiet || systemReduced
  const effectiveQuality = reduced ? 'lite' : quality
  const [section, setSection] = useState(0)
  const [favorite, setFavorite] = useState(false)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [failSave, setFailSave] = useState(false)
  const [replaying, setReplaying] = useState(false)
  const [reference, setReference] = useState<Candidate | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const referenceTrigger = useRef<HTMLElement | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      clearTimeout(saveTimer.current)
    },
    [],
  )
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.quality = effectiveQuality
  }, [dark, effectiveQuality])
  useEffect(() => {
    window.history.replaceState(null, '', `?${selectionSearch(selection)}`)
  }, [selection])
  useEffect(() => {
    if (!reference) return
    const modal = dialog.current
    referenceTrigger.current = document.activeElement as HTMLElement
    modal?.showModal()
    return () => {
      modal?.close()
      referenceTrigger.current?.focus()
    }
  }, [reference])
  function save() {
    clearTimeout(saveTimer.current)
    setSaveState('saving')
    saveTimer.current = setTimeout(() => setSaveState(failSave ? 'error' : 'saved'), 850)
  }
  function stopReplay() {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setReplaying(false)
  }
  function replay() {
    stopReplay()
    setSection(0)
    setReplaying(true)
    if (reduced) {
      setSection(1)
      setFavorite(true)
      setReplaying(false)
      return
    }
    timers.current = [
      setTimeout(() => setSection(1), 250),
      setTimeout(() => {
        setSection(3)
        setFavorite(true)
      }, 1000),
      setTimeout(() => {
        setSection(0)
        setReplaying(false)
      }, 1800),
    ]
  }
  function reset() {
    stopReplay()
    clearTimeout(saveTimer.current)
    setSaveState('idle')
    setFavorite(false)
    setSection(0)
  }
  function setQualityPreference(pref: QualityPref) {
    setQuality(pref === 'auto' ? 'standard' : pref)
  }
  const panels = selection.compare ? [selection.first, selection.second] : [selection.first]
  return (
    <QualityContext
      value={{ pref: effectiveQuality, quality: effectiveQuality, setPref: setQualityPreference }}
    >
      <div className="el-app" data-reduced={reduced || undefined}>
        <a className="el-skip" href="#samples">
          비교 요소로 건너뛰기
        </a>
        <header className="el-top">
          <a className="el-brand" href="./">
            Koktelo<span>DESIGN STUDY / 01</span>
          </a>
          <span className="el-lab-mark">
            UI 실험실 <i />
          </span>
        </header>
        <main>
          <div className="el-intro">
            <div>
              <p className="el-eyebrow">작은 차이가 만드는, 다른 감각</p>
              <h1>
                보고, 누르고,
                <br />
                나란히 비교하세요<span>.</span>
              </h1>
            </div>
            <div className="el-intro-aside">
              <p>
                같은 여섯 요소, 네 가지 표현.
                <br />
                빛과 선, 깊이와 움직임을 직접 느껴보세요.
              </p>
              <a href="#samples">
                요소 살펴보기 <ArrowDown size={16} aria-hidden />
              </a>
            </div>
          </div>
          <div className="el-toolbar" aria-label="비교 설정">
            <div className="el-candidate-list" aria-label="첫 번째 후보">
              {CANDIDATES.map((kind) => (
                <button
                  key={kind}
                  className="el-candidate"
                  aria-pressed={selection.first === kind}
                  onClick={() => setSelection((s) => chooseCandidate(s, 'first', kind))}
                >
                  <span>{DESIGNS[kind].letter}</span>
                  <span>{DESIGNS[kind].name}</span>
                </button>
              ))}
            </div>
            <div className="el-tools">
              <div className="el-view-buttons" aria-label="보기 방식">
                <button
                  aria-pressed={!selection.compare}
                  onClick={() => setSelection((s) => ({ ...s, compare: false }))}
                >
                  한 후보
                </button>
                <button
                  aria-pressed={selection.compare}
                  onClick={() => setSelection((s) => ({ ...s, compare: true }))}
                >
                  나란히
                </button>
              </div>
              {selection.compare && (
                <label className="el-select-label">
                  비교 대상
                  <select
                    value={selection.second}
                    onChange={(e) =>
                      setSelection((s) => chooseCandidate(s, 'second', e.target.value as Candidate))
                    }
                  >
                    {CANDIDATES.filter((c) => c !== selection.first).map((kind) => (
                      <option key={kind} value={kind}>
                        {DESIGNS[kind].letter} · {DESIGNS[kind].name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button className="el-tool-button" onClick={replaying ? stopReplay : replay}>
                <Play size={15} aria-hidden />
                {replaying ? '재생 중지' : '모션 재생'}
              </button>
              <button className="el-tool-button" onClick={reset}>
                <RotateCcw size={15} aria-hidden />
                초기화
              </button>
              <details className="el-settings">
                <summary>표현 설정</summary>
                <div>
                  <label>
                    효과
                    <select
                      aria-label="효과 품질"
                      value={quality}
                      onChange={(e) => setQuality(e.target.value as typeof quality)}
                    >
                      <option value="liquid">리퀴드</option>
                      <option value="standard">보통</option>
                      <option value="lite">저성능</option>
                    </select>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={quiet}
                      onChange={(e) => setQuiet(e.target.checked)}
                    />
                    동작·효과 줄이기
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={failSave}
                      onChange={(e) => setFailSave(e.target.checked)}
                    />
                    저장 실패 시연
                  </label>
                </div>
              </details>
            </div>
          </div>
          <div className="el-comparison-note">
            <span>
              <i />
              {selection.compare
                ? '두 후보의 상태가 함께 바뀝니다.'
                : '원하는 요소를 직접 눌러보세요.'}
            </span>
            <span>
              {dark ? '다크' : '라이트'} /{' '}
              {reduced
                ? '동작 줄임'
                : quality === 'liquid'
                  ? '리퀴드'
                  : quality === 'standard'
                    ? '보통'
                    : '저성능'}
            </span>
          </div>
          <div className="el-panels" id="samples" data-count={panels.length}>
            {panels.map((kind) => (
              <Samples
                key={kind}
                kind={kind}
                section={section}
                setSection={(n) => {
                  stopReplay()
                  setSection(n)
                }}
                favorite={favorite}
                toggleFavorite={() => setFavorite((f) => !f)}
                dark={dark}
                toggleDark={() => setDark((d) => !d)}
                saveState={saveState}
                save={save}
                switchRefraction={!selection.compare}
                replaying={replaying}
                openReference={() => setReference(kind)}
              />
            ))}
          </div>
          <p className="el-live kt-visually-hidden" role="status">
            {saveState === 'saving' ? '저장 중' : saveState === 'saved' ? '레시피 저장 완료' : ''}
          </p>
        </main>
        <footer className="el-page-footer">
          <span>Koktelo · Component studies</span>
          <p>후보 연구용입니다. 저장·즐겨찾기는 이 화면 안에서만 동작합니다.</p>
          <a href="https://liquidglassdesign.com/" target="_blank" rel="noreferrer">
            디자인 레퍼런스 <ChevronRight size={13} aria-hidden />
          </a>
        </footer>
        {reference && (
          <dialog
            ref={dialog}
            className="el-dialog"
            onCancel={() => setReference(null)}
            onClick={(e) => {
              if (e.target === e.currentTarget) setReference(null)
            }}
          >
            <div>
              <h2>{DESIGNS[reference].letter} · 원안 이미지</h2>
              <button aria-label="원안 닫기" onClick={() => setReference(null)}>
                <X size={22} aria-hidden />
              </button>
            </div>
            <img
              src={DESIGNS[reference].image}
              alt={`${DESIGNS[reference].name}의 요소·상태 비교 원안`}
            />
            <p>생성 이미지와 실제 브라우저 표현은 다를 수 있습니다.</p>
          </dialog>
        )}
      </div>
    </QualityContext>
  )
}
