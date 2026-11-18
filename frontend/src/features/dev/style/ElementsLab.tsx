import { ArrowRight, BookmarkPlus, Check, Plus, Search, Star } from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { GlassNav } from '../../../design-system/glass/GlassNav'
import styles from './ElementsLab.module.css'
import { photo } from './photos'
import { Segmented } from './Segmented'

/**
 * D-011 (토론 중) — 세부 요소 언어 후보. 페이지 구조가 아니라 버튼 · 칩 · 탭 · 카드 · 목록 · 막대 · 스위치 · 입력의
 * **모양과 움직임**을 후보별로 같은 데이터 · 같은 DOM에 입혀 비교한다. 어느 것도 확정이 아니다.
 * 색 · 모서리 · 그림자는 토큰만, 글자 굵기는 합의값 400/500만 쓴다. 동작 줄이기 · lite에서는 움직임을 끈다.
 * 칵테일 수치 · 평점은 시연용 가상 값.
 */
type ElementLanguage = 'ink' | 'jelly' | 'tactile' | 'kinetic' | 'light'

const LANGUAGES: readonly {
  value: ElementLanguage
  label: string
  idea: string
  motion: string
}[] = [
  {
    value: 'ink',
    label: 'A 잉크 선',
    idea: '편집 디자인 — 각진 모서리 · 가는 선 · 밑줄. 색은 사진과 주 행동에만',
    motion: '선이 그려진다: 밑줄이 왼쪽에서 자라고, 탭 선이 미끄러지고, 화살표가 앞으로 나간다',
  },
  {
    value: 'jelly',
    label: 'B 젤리 유리',
    idea: '둥근 알약 · 유리 렌즈 · 베벨. 선택 표시는 렌즈 하나로 통일',
    motion: '스프링: 누르면 말랑하게 눌리고, 놓으면 살짝 튀고, 스위치 손잡이가 늘어나며 건너간다',
  },
  {
    value: 'tactile',
    label: 'C 코스터 촉감',
    idea: '종이 코스터 같은 물성 — 올라온 버튼 · 눌린 선택 · 눈금 막대',
    motion: '깊이: 누르면 내려앉고, 카드가 손끝 쪽으로 기울고, 눈금이 한 칸씩 찬다',
  },
  {
    value: 'kinetic',
    label: 'D 움직이는 글자',
    idea: '타이포그래피가 주인공 — 장식 없이 글자 · 숫자 · 번호로 위계',
    motion:
      '글자가 움직인다: 숫자가 굴러 바뀌고, 라벨이 위로 넘어가고, 이름이 올라오며 정보가 드러난다',
  },
  {
    value: 'light',
    label: 'E 사진의 빛',
    idea: '사진 색이 화면에 번진다 — 카드 아래 사진 빛, 손끝을 따라오는 반사광',
    motion: '빛: 손끝을 따라 광택이 움직이고, 고른 탭 아래 빛이 옮겨 가고, 막대가 한 번 반짝인다',
  },
]

const CHIPS = ['진', '럼', '버번', '데킬라', '보드카'] as const
const TABS = ['재료', '만드는 법', '맛', '리뷰'] as const
const SERVINGS = [1, 2, 4] as const
/** 마가리타 1잔 — 분량은 잔 수만큼 곱한다 */
const INGREDIENTS = [
  { name: '블랑코 데킬라', ml: 50 },
  { name: '라임즙', ml: 25 },
  { name: '오렌지 리큐어', ml: 20 },
] as const
const FLAVORS = [
  { key: 'sour', label: '산미', value: 4 },
  { key: 'sweet', label: '단맛', value: 2 },
  { key: 'bitter', label: '쓴맛', value: 1 },
] as const
const CARDS = [
  { photo: 2, name: '네그로니', en: 'Negroni', meta: '진 · 24%' },
  { photo: 4, name: '피나 콜라다', en: 'Piña Colada', meta: '럼 · 13%' },
] as const

/** 손끝 위치를 CSS 변수로 — E(반사광) · C(기울기)가 쓰고, 나머지 후보는 무시한다 */
function trackPointer(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width
  const y = (e.clientY - r.top) / r.height
  el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
  el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
  el.style.setProperty('--rx', `${((0.5 - y) * 6).toFixed(2)}deg`)
  el.style.setProperty('--ry', `${((x - 0.5) * 6).toFixed(2)}deg`)
}

function resetPointer(e: PointerEvent<HTMLElement>) {
  for (const v of ['--mx', '--my', '--rx', '--ry']) e.currentTarget.style.removeProperty(v)
}

/** 숫자 자리마다 0~9 띠를 두고 옮긴다 — D(움직이는 글자)만 굴리고, 나머지 후보는 바로 바뀐다 */
function Roll({ text }: { text: string }) {
  const chars = [...text]
  return (
    <span className={styles.roll}>
      <span className={styles.srOnly}>{text}</span>
      {chars.map((c, i) => {
        // 오른쪽 끝 기준 자리 — 자릿수가 바뀌어도 일의 자리 띠가 그대로 굴러간다
        const place = chars.length - i
        if (!/\d/.test(c)) {
          return (
            <span key={`s${place}`} className={styles.rollChar} aria-hidden>
              {c}
            </span>
          )
        }
        return (
          <span key={`d${place}`} className={styles.rollCol} aria-hidden>
            <span className={styles.rollStrip} style={{ '--d': Number(c) } as CSSProperties}>
              {'0123456789'.split('').map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

/** 탭 표시 위치 — 고른 탭의 위치 · 폭을 CSS 변수로 (A 선 · C 손잡이 · D 번호 · E 빛이 각자 그린다) */
function Tabs({ lang }: { lang: ElementLanguage }) {
  const [active, setActive] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  // 첫 측정 전에는 표시가 0에서 자라 보이지 않게 이동을 끈다 (offset 읽기가 스타일을 먼저 계산하므로)
  const [box, setBox] = useState({ x: 0, w: 0 })
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const el = list.current?.children[active] as HTMLElement | undefined
    if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth })
  }, [active, lang])

  // 첫 위치를 그린 다음 프레임부터 움직임을 켠다 — 같은 스타일 변경에서 켜면 0에서 자라 보인다
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  if (lang === 'jelly') {
    return (
      <div className={styles.tabsOnPhoto}>
        <img src={photo(1)} alt="" className={styles.tabsPhoto} />
        <GlassNav activeKey={active} className={styles.jellyTabs} aria-label="섹션 (후보 B)">
          {TABS.map((t, i) => (
            <button
              key={t}
              type="button"
              className={styles.tab}
              aria-current={i === active ? 'true' : undefined}
              onClick={() => setActive(i)}
            >
              {t}
            </button>
          ))}
        </GlassNav>
      </div>
    )
  }

  return (
    <div
      ref={list}
      className={styles.tabs}
      role="group"
      aria-label="섹션"
      data-ready={ready ? '' : undefined}
      style={{ '--x': `${box.x}px`, '--w': `${box.w}px` } as CSSProperties}
    >
      {TABS.map((t, i) => (
        <button
          key={t}
          type="button"
          className={styles.tab}
          aria-current={i === active ? 'true' : undefined}
          onClick={() => setActive(i)}
        >
          <span className={styles.tabIndex} aria-hidden>
            {String(i + 1).padStart(2, '0')}
          </span>
          <span className={styles.tabLabel}>{t}</span>
        </button>
      ))}
      <span className={styles.tabMark} aria-hidden />
    </div>
  )
}

function Panel({
  title,
  hint,
  children,
}: {
  title: string
  hint: string
  children: React.ReactNode
}) {
  return (
    <section className={styles.panel}>
      <header className={styles.panelHead}>
        <h4 className={styles.panelTitle}>{title}</h4>
        <p className={styles.panelHint}>{hint}</p>
      </header>
      {children}
    </section>
  )
}

function Board({ lang }: { lang: ElementLanguage }) {
  const [chips, setChips] = useState<ReadonlySet<string>>(new Set(['진', '데킬라']))
  const [servings, setServings] = useState<(typeof SERVINGS)[number]>(1)
  const [on, setOn] = useState(true)
  const [replay, setReplay] = useState(0)
  const servingName = useId()
  const searchId = useId()

  return (
    <div className={styles.board} data-lang={lang}>
      <Panel title="주 행동 · 보조 행동" hint="올려 보고 · 눌러 보기">
        <div className={styles.row}>
          <button
            type="button"
            className={styles.primary}
            onPointerMove={trackPointer}
            onPointerLeave={resetPointer}
          >
            <span className={styles.btnText}>
              <span>레시피 보기</span>
              <span aria-hidden>레시피 보기</span>
            </span>
            <ArrowRight aria-hidden size={18} className={styles.btnArrow} />
          </button>
          <button type="button" className={styles.secondary}>
            <BookmarkPlus aria-hidden size={18} />
            <span className={styles.secondaryText}>저장</span>
          </button>
        </div>
      </Panel>

      <Panel title="필터 칩" hint="여러 개 고르기">
        <div className={styles.chips}>
          {CHIPS.map((c) => {
            const pressed = chips.has(c)
            return (
              <button
                key={c}
                type="button"
                className={styles.chip}
                aria-pressed={pressed}
                onClick={() =>
                  setChips((prev) => {
                    const next = new Set(prev)
                    if (next.has(c)) next.delete(c)
                    else next.add(c)
                    return next
                  })
                }
              >
                <span className={styles.chipMark} aria-hidden>
                  {pressed ? <Check size={14} /> : <Plus size={14} />}
                </span>
                {c}
              </button>
            )
          })}
        </div>
      </Panel>

      <Panel title="섹션 탭" hint="탭을 바꿔 표시가 옮겨 가는 모양 보기">
        <Tabs lang={lang} />
      </Panel>

      <Panel title="사진 카드" hint="올려 보기 · 초점 이동">
        <div className={styles.cards}>
          {CARDS.map((c) => (
            <button
              key={c.name}
              type="button"
              className={styles.card}
              onPointerMove={trackPointer}
              onPointerLeave={resetPointer}
            >
              <span className={styles.cardMedia}>
                <img className={styles.cardGlow} src={photo(c.photo)} alt="" aria-hidden />
                <img className={styles.cardImage} src={photo(c.photo)} alt="" />
              </span>
              <span className={styles.cardName}>{c.name}</span>
              <span className={styles.cardEn}>{c.en}</span>
              <span className={styles.cardMeta}>{c.meta}</span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="재료 · 분량" hint="잔 수를 바꿔 숫자가 바뀌는 모양 보기">
        <div className={styles.servings} role="radiogroup" aria-label="잔 수">
          {SERVINGS.map((n) => (
            <label key={n} className={styles.serving}>
              <input
                type="radio"
                name={servingName}
                checked={servings === n}
                onChange={() => setServings(n)}
              />
              <span>{n}잔</span>
            </label>
          ))}
        </div>
        <ul className={styles.ingredients}>
          {INGREDIENTS.map((it, i) => (
            <li key={it.name}>
              <span className={styles.ingIndex} aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{it.name}</span>
              <span className={styles.amount}>
                <Roll text={`${it.ml * servings}ml`} />
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="평점 · 출처" hint="상세 화면의 신뢰 표시">
        <p className={styles.rating}>
          <Star aria-hidden size={16} className={styles.star} />
          <span className={styles.ratingValue}>
            <Roll text="4.6" />
          </span>
          <span className={styles.ratingSplit}>전문가 4.8 · 일반 4.5</span>
          <span className={styles.source}>공식 레시피</span>
        </p>
      </Panel>

      <Panel title="맛 막대" hint="처음 보일 때 한 번 움직인다">
        <div className={styles.bars} key={replay}>
          {FLAVORS.map((f, i) => (
            <div
              key={f.key}
              className={styles.bar}
              data-flavor={f.key}
              style={{ '--v': f.value / 5, '--i': i } as CSSProperties}
            >
              <span className={styles.barLabel}>
                {f.label}
                <span className={styles.barValue}>
                  <Roll text={String(f.value)} />
                  /5
                </span>
              </span>
              <span className={styles.barTrack} aria-hidden>
                <span className={styles.barFill} />
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    className={styles.barNotch}
                    data-on={n <= f.value}
                    style={{ '--n': n } as CSSProperties}
                  />
                ))}
              </span>
            </div>
          ))}
        </div>
        <button type="button" className={styles.replay} onClick={() => setReplay((r) => r + 1)}>
          다시 재생
        </button>
      </Panel>

      <Panel title="스위치 · 검색 입력" hint="켜고 끄기 · 입력 칸에 초점">
        <div className={styles.row}>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            className={styles.switch}
            onClick={() => setOn((v) => !v)}
          >
            <span className={styles.switchTrack} aria-hidden>
              <span className={styles.switchThumb} />
            </span>
            <span>새 레시피 알림</span>
          </button>
        </div>
        <label className={styles.field} htmlFor={searchId}>
          <Search aria-hidden size={18} className={styles.fieldIcon} />
          <input id={searchId} type="search" placeholder=" " className={styles.fieldInput} />
          <span className={styles.fieldLabel}>칵테일 · 재료 검색</span>
          <span className={styles.fieldLine} aria-hidden />
        </label>
      </Panel>
    </div>
  )
}

export function ElementsLab() {
  const [lang, setLang] = useState<ElementLanguage>('ink')
  const current = LANGUAGES.find((l) => l.value === lang)
  return (
    <section className={styles.lab} aria-labelledby="sg-elements" data-elements-lab>
      <h2 id="sg-elements" className={styles.labTitle}>
        세부 요소 후보{' '}
        <span className={styles.labHint}>D-011 토론 중 · 같은 요소 · 같은 데이터</span>
      </h2>
      <Segmented
        legend="후보"
        options={LANGUAGES.map(({ value, label }) => ({ value, label }))}
        value={lang}
        onChange={setLang}
      />
      <div className={styles.concept}>
        <p className={styles.conceptIdea}>{current?.idea}</p>
        <p className={styles.conceptMotion}>움직임 · {current?.motion}</p>
      </div>
      <Board key={lang} lang={lang} />
    </section>
  )
}
