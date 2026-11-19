import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { BASES, COCKTAILS, findCocktail } from '../../data/cocktails'
import { ME, POSTS } from '../../data/community'
import { Photo, Screen, TasteMeter } from '../../site/kit'
import { useCalm } from '../../site/motion'
import { useReading, useSeen } from './hooks'

/** 세로 글자 — 한 자씩 먹이 번지듯 내려앉는다(Hanok Stay의 세로 한자 한 줄) */
function Vertical({ text, className = '', as: Tag = 'p' }: { text: string; className?: string; as?: 'p' | 'h1' | 'span' }) {
  return (
    <Tag className={`y-vertical ${className}`}>
      <span className="k-sr">{text}</span>
      {[...text].map((ch, i) => (
        <span key={`${ch}-${i}`} aria-hidden="true" style={{ '--i': i } as CSSProperties}>
          {ch}
        </span>
      ))}
    </Tag>
  )
}

const SLIDES = [
  { slug: 'negroni', phrase: '쓴맛으로 여는 저녁' },
  { slug: 'old-fashioned', phrase: '얼음이 녹는 만큼만' },
  { slug: 'aperol-spritz', phrase: '해 지기 전의 한 잔' },
] as const

/** 넘김 간격 — 진행선 애니메이션이 끝나면 다음 장으로 (멈추면 진행선도 그 자리에 선다) */
const HOLD_MS = 6500

/**
 * 첫 장면 — Time Stood Still의 넘기는 전시 배너 + Hanok Stay의 세로 글자.
 * 사진은 아주 천천히 다가오고(멈춘 시간), 장이 바뀔 때 겹쳐 사라지며 세로 문장이 한 자씩 새로 내려앉는다.
 * 자동 넘김은 진행선(CSS 애니메이션)이 끝나는 순간에 일어나므로, 올려 두거나 초점을 두면 진행선과 함께 정확히 멈춘다.
 * 멈춤 버튼 · 이전/다음 · 점 이동. 동작 줄이기 · lite에서는 자동 넘김 없음.
 */
function StillBanner() {
  const calm = useCalm()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hold, setHold] = useState(false)
  const go = (n: number) => setIndex((n + SLIDES.length) % SLIDES.length)
  const auto = !calm && !paused

  return (
    <section
      className="y-banner"
      aria-roledescription="넘기는 배너"
      aria-label="오늘의 잔"
      data-hold={hold || paused || undefined}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false)
      }}
    >
      <div className="y-banner-stage" aria-live={auto ? 'off' : 'polite'}>
        {SLIDES.map((s, i) => {
          const c = findCocktail(s.slug)
          const on = i === index
          return (
            <div
              key={s.slug}
              className="y-slide"
              data-on={on || undefined}
              role="group"
              aria-roledescription="장"
              aria-label={`${i + 1} / ${SLIDES.length}: ${c.ko}`}
              aria-hidden={!on}
              inert={!on}
            >
              <Photo className="y-slide-photo" src={c.photo} alt={`${c.ko} 한 잔`} eager={i === 0} />
              {on && <Vertical key={`v-${index}`} text={s.phrase} className="y-slide-phrase" />}
              <div className="y-slide-caption">
                <p className="y-slide-name">
                  {c.ko} <span>{c.en}</span>
                </p>
                <p className="y-slide-date">
                  {c.era} — {c.place}
                </p>
                <Link className="y-slide-link" to={`/cocktails/${c.slug}`}>
                  이 잔 보기
                </Link>
              </div>
            </div>
          )
        })}
        <button type="button" className="y-banner-arrow" data-dir="prev" aria-label="이전 장" onClick={() => go(index - 1)}>
          <ChevronLeft aria-hidden="true" size={28} strokeWidth={1.25} />
        </button>
        <button type="button" className="y-banner-arrow" data-dir="next" aria-label="다음 장" onClick={() => go(index + 1)}>
          <ChevronRight aria-hidden="true" size={28} strokeWidth={1.25} />
        </button>
      </div>
      <div className="y-banner-bar">
        <ol className="y-dots">
          {SLIDES.map((s, i) => (
            <li key={s.slug}>
              <button type="button" className="y-dot" aria-label={`${i + 1}번째 장`} aria-current={i === index || undefined} onClick={() => go(i)}>
                <span className="y-dot-track">
                  {i === index && auto && (
                    <span
                      key={`p-${index}`}
                      className="y-dot-progress"
                      style={{ '--hold': `${HOLD_MS}ms` } as CSSProperties}
                      onAnimationEnd={() => go(index + 1)}
                    />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>
        {!calm && (
          <button type="button" className="y-banner-pause" aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
            {paused ? <Play aria-hidden="true" size={16} /> : <Pause aria-hidden="true" size={16} />}
            {paused ? '다시 넘기기' : '멈추기'}
          </button>
        )}
      </div>
    </section>
  )
}

/** Hanok Stay의 "소개" 칸 — 좁은 글 칸(작은 사진 · 더 알아보기) + 넓은 사진. 넓은 사진은 위에서 아래로 천천히 열린다 */
function WeekFeature() {
  const c = findCocktail('daiquiri')
  const side = findCocktail('mojito')
  const [ref, seen] = useSeen<HTMLElement>()
  return (
    <section ref={ref} className="y-feature" data-seen={seen || undefined} aria-labelledby="y-week">
      <div className="y-feature-text">
        <p className="y-eyebrow">이번 주의 잔</p>
        <h2 id="y-week" className="y-feature-title">
          {c.ko}
        </h2>
        <p className="y-feature-body">
          {c.note} 럼과 라임, 설탕 세 가지뿐이라 재료보다 흔드는 손이 맛을 정합니다. 이번 주에는 얼음을 크게, 흔드는 시간을 짧게 해 보세요.
        </p>
        <figure className="y-feature-side">
          <Photo src={side.photo} alt="" ratio="4 / 3" />
          <figcaption>
            {side.ko} ({side.era}) — 같은 럼, 다른 밤
          </figcaption>
        </figure>
        <Link className="y-arrow-link" to={`/cocktails/${c.slug}`}>
          더 알아보기 →
        </Link>
      </div>
      <div className="y-feature-photo">
        <Photo src={c.photo} alt={`${c.ko} 한 잔`} ratio="5 / 4" />
      </div>
    </section>
  )
}

/** Time Stood Still의 EXHIBITION 줄 — 굵은 영문 제목 + 한 줄 부제, 사진 셋 */
function Exhibition() {
  const items = ['manhattan', 'margarita', 'espresso-martini'].map((s) => findCocktail(s))
  return (
    <section className="y-exhibit" aria-labelledby="y-exhibit-title">
      <header className="y-head">
        <h2 id="y-exhibit-title" className="y-head-title">
          EXHIBITION
        </h2>
        <p className="y-head-sub">지금 바에 걸려 있는 잔들을 소개합니다.</p>
      </header>
      <ol className="y-exhibit-row">
        {items.map((c) => (
          <li key={c.slug}>
            <Link to={`/cocktails/${c.slug}`} className="y-exhibit-item">
              <Photo src={c.photo} alt="" ratio="3 / 4" />
              <span className="y-exhibit-name">{c.ko}</span>
              <span className="y-exhibit-sub">
                {c.era} · {c.place} · {c.glass}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

/**
 * Hanok Stay의 객실 칸 — 왼쪽: 제목 · 짧은 글 · 세로 분류 목록, 오른쪽: 옆으로 넘기는 사진 줄.
 * 분류를 바꾸면 사진들이 왼쪽부터 차례로 다시 놓인다. 화살표는 한 장씩 넘긴다(동작 줄이기면 즉시).
 */
function Collection() {
  const calm = useCalm()
  const [base, setBase] = useState<string>('전체')
  const items = base === '전체' ? COCKTAILS : COCKTAILS.filter((c) => c.base === base)
  const rail = useRef<HTMLOListElement>(null)
  const step = (dir: 1 | -1) => {
    const el = rail.current
    const first = el?.firstElementChild as HTMLElement | null
    if (!el || !first) return
    el.scrollBy({ left: dir * (first.offsetWidth + 20), behavior: calm ? 'auto' : 'smooth' })
  }
  return (
    <section className="y-collection" aria-labelledby="y-collection-title">
      <div className="y-collection-side">
        <h2 id="y-collection-title" className="y-feature-title">
          콕텔로 도감
        </h2>
        <p className="y-feature-body">클래식 {COCKTAILS.length}잔. 기주를 고르면 그 술로 만든 잔만 걸립니다.</p>
        <ul className="y-cats" aria-label="기주">
          {['전체', ...BASES].map((b) => (
            <li key={b}>
              <button type="button" className="y-cat" aria-pressed={base === b} onClick={() => setBase(b)}>
                {b}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="y-collection-rail">
        <ol key={base} ref={rail} className="y-rail-list" tabIndex={0} aria-label={`${base} ${items.length}잔`}>
          {items.map((c, i) => (
            <li key={c.slug} style={{ '--i': i } as CSSProperties}>
              <Link to={`/cocktails/${c.slug}`} className="y-rail-item">
                <Photo src={c.photo} alt="" ratio="3 / 4" />
                <span className="y-exhibit-name">{c.ko}</span>
                <span className="y-exhibit-sub">
                  {c.base} · {c.abv}%
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="y-rail-nav">
          <button type="button" className="y-banner-arrow" aria-label="이전 잔들" onClick={() => step(-1)}>
            <ChevronLeft aria-hidden="true" size={24} strokeWidth={1.25} />
          </button>
          <button type="button" className="y-banner-arrow" aria-label="다음 잔들" onClick={() => step(1)}>
            <ChevronRight aria-hidden="true" size={24} strokeWidth={1.25} />
          </button>
          <Link className="y-arrow-link" to="/cocktails">
            도감 전체 →
          </Link>
        </div>
      </div>
    </section>
  )
}

export function GoyojaeHome() {
  return (
    <Screen name="home">
      <StillBanner />
      <WeekFeature />
      <Exhibition />
      <Collection />
      <section className="y-board" aria-labelledby="y-board-title">
        <header className="y-head">
          <h2 id="y-board-title" className="y-head-title">
            BOARD
          </h2>
          <p className="y-head-sub">바텐더와 홈텐더가 새로 남긴 글입니다.</p>
        </header>
        <ol className="y-board-row">
          {POSTS.slice(0, 3).map((p) => (
            <li key={p.id}>
              <Link to={`/community/posts/${p.id}`} className="y-board-item">
                <span className="y-exhibit-sub">[{p.board}]</span>
                <span className="y-exhibit-name">{p.title}</span>
                <span className="y-board-excerpt">{p.excerpt}</span>
                <span className="y-exhibit-sub">
                  {p.author} · {p.ago}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </Screen>
  )
}

const ORDINAL = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째']

export function GoyojaeDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const stepsRef = useRef<HTMLOListElement>(null)
  const reading = useReading(stepsRef)
  const [figRef, seen] = useSeen<HTMLElement>(0.05)
  const related = COCKTAILS.filter((x) => x.slug !== c.slug && x.base === c.base)
    .concat(COCKTAILS.filter((x) => x.base !== c.base))
    .slice(0, 3)

  return (
    <Screen name="detail">
      <article className="y-detail" key={c.slug}>
        <header className="y-detail-name">
          <Vertical as="h1" text={c.ko} className="y-detail-title" />
          <p className="y-detail-en">
            {c.en.toUpperCase()} · {c.era}
          </p>
        </header>

        <figure ref={figRef} className="y-detail-figure" data-seen={seen || undefined}>
          <Photo src={c.photo} alt={`${c.ko} 한 잔`} ratio="3 / 4" eager />
          <figcaption className="y-exhibit-sub">
            {c.glass} · {c.place}에서 처음 · {c.ml} ml
          </figcaption>
        </figure>

        <div className="y-detail-text">
          <p className="y-detail-note">{c.note}</p>
          <dl className="y-facts">
            <div>
              <dt>도수</dt>
              <dd>{c.abv}%</dd>
            </div>
            <div>
              <dt>기주</dt>
              <dd>{c.base}</dd>
            </div>
            <div>
              <dt>평점</dt>
              <dd>
                {c.rating} <span className="y-exhibit-sub">({c.reviews})</span>
              </dd>
            </div>
          </dl>

          <section aria-labelledby="y-ing">
            <h2 id="y-ing" className="y-detail-h2">
              재료
            </h2>
            <ul className="y-ing">
              {c.ingredients.map((i) => (
                <li key={i.name} data-have={ME.bar.includes(i.name) || undefined}>
                  <span>
                    {i.name}
                    {ME.bar.includes(i.name) && <span className="y-have"> · 내 바에 있음</span>}
                  </span>
                  <span className="y-exhibit-sub">{i.amount}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="y-steps">
            <h2 id="y-steps" className="y-detail-h2">
              만드는 법
            </h2>
            <ol ref={stepsRef} className="y-steps">
              {c.steps.map((s, i) => (
                <li key={s.text} className="y-step" data-reading={i === reading || undefined} aria-current={i === reading ? 'step' : undefined}>
                  <span className="y-step-no">{ORDINAL[i] ?? `${i + 1}`}</span>
                  <span className="y-step-text">{s.text}</span>
                  <span className="y-exhibit-sub">{s.sec}초</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="y-taste">
            <h2 id="y-taste" className="y-detail-h2">
              맛
            </h2>
            <TasteMeter cocktail={c} />
          </section>
        </div>
      </article>

      <section className="y-exhibit" aria-labelledby="y-related">
        <header className="y-head">
          <h2 id="y-related" className="y-head-title">
            NEXT ROOM
          </h2>
          <p className="y-head-sub">이 잔 다음에 들르기 좋은 잔.</p>
        </header>
        <ol className="y-exhibit-row">
          {related.map((r) => (
            <li key={r.slug}>
              <Link to={`/cocktails/${r.slug}`} className="y-exhibit-item">
                <Photo src={r.photo} alt="" ratio="3 / 4" />
                <span className="y-exhibit-name">{r.ko}</span>
                <span className="y-exhibit-sub">
                  {r.base} · {r.abv}%
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </Screen>
  )
}
