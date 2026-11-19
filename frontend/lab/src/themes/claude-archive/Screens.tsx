import { useRef, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { BASES, COCKTAILS, findCocktail, TASTE_LABEL, type TasteKey } from '../../data/cocktails'
import { ME, POSTS } from '../../data/community'
import { Photo, Screen } from '../../site/kit'
import { useInked, useParallax, usePointerTo } from './hooks'
import { Arrow, Loop, Note, Strike } from './marks'

/**
 * 콜라주 자리 — Archive 첫 화면처럼 크기 · 높이가 다른 사진이 여백을 두고 흩어진다.
 * x · y · w는 무대 폭에 대한 %, depth는 스크롤 시차(클수록 빨리 지나감), tilt는 종이를 대충 붙인 기울기.
 */
const PIECES = [
  { slug: 'negroni', x: 3, y: 22, w: 21, depth: 0.12, tilt: -1.5 },
  { slug: 'mojito', x: 30, y: 2, w: 17, depth: 0.28, tilt: 1 },
  { slug: 'espresso-martini', x: 51, y: 30, w: 15, depth: 0.06, tilt: 0 },
  { slug: 'aperol-spritz', x: 71, y: 6, w: 24, depth: 0.2, tilt: 1.5 },
  { slug: 'dry-martini', x: 22, y: 58, w: 14, depth: 0.32, tilt: -2 },
  { slug: 'whiskey-sour', x: 80, y: 60, w: 15, depth: 0.1, tilt: -1 },
] as const

export function ArchiveHome() {
  const stage = useRef<HTMLElement>(null)
  useParallax(stage)
  // 펜은 보는 곳을 따라간다 — 올리거나 초점을 둔 사진에 고리가 다시 그려지고 메모가 바뀐다
  const [pick, setPick] = useState(0)
  const picked = findCocktail(PIECES[pick]?.slug)
  const [base, setBase] = useState<string>('전체')
  const works = base === '전체' ? COCKTAILS : COCKTAILS.filter((c) => c.base === base)
  const [notesRef, inked] = useInked<HTMLElement>()

  return (
    <Screen name="home">
      <section ref={stage} className="a-collage" aria-labelledby="a-word">
        {PIECES.map((p, i) => {
          const c = findCocktail(p.slug)
          const on = i === pick
          return (
            <Link
              key={p.slug}
              to={`/cocktails/${c.slug}`}
              className="a-piece"
              data-on={on || undefined}
              style={{ '--x': p.x, '--y': p.y, '--w': p.w, '--depth': p.depth, '--tilt': `${p.tilt}deg` } as CSSProperties}
              onPointerEnter={() => setPick(i)}
              onFocus={() => setPick(i)}
            >
              <Photo className="a-piece-photo" src={c.photo} alt="" eager={i < 3} />
              <span className="a-piece-cap">
                <span className="a-piece-no">{String(COCKTAILS.indexOf(c) + 1).padStart(2, '0')}</span> {c.ko}
              </span>
              <Loop key={on ? `on-${i}` : 'off'} on={on} seed={i} className="a-piece-loop" />
            </Link>
          )
        })}
        <p
          className="a-collage-note"
          aria-live="polite"
          data-side={(PIECES[pick]?.x ?? 0) > 50 ? 'left' : 'right'}
          style={{ '--x': PIECES[pick]?.x, '--y': PIECES[pick]?.y, '--w': PIECES[pick]?.w } as CSSProperties}
        >
          <Arrow key={pick} className="a-collage-arrow" flip={(PIECES[pick]?.x ?? 0) > 50} />
          <Note key={`n-${pick}`} tilt={-6}>
            {picked.moods[0]} 한 잔 — {picked.ko}
          </Note>
        </p>
        <h1 id="a-word" className="a-word">
          콕텔로.
        </h1>
      </section>

      <section className="a-welcome" aria-label="소개">
        <span className="a-label">Welcome</span>
        <p className="a-welcome-text">
          바텐더와 홈텐더가 남긴 칵테일 기록을 모았습니다. 잔마다 처음 만들어진 해와 도시, 재료의 비율, 그리고 만들면서 적어 둔 메모가 붙어 있습니다.
          사진 위의 펜 자국은 누군가 먼저 다녀간 흔적입니다.
        </p>
        <span className="a-year">(2026)</span>
      </section>

      <section className="a-works" aria-labelledby="a-works-title">
        <header className="a-works-head">
          <h2 id="a-works-title" className="a-h2">
            Works <span className="a-count">{works.length}</span>
          </h2>
          <div className="a-filter" role="group" aria-label="기주로 거르기">
            {['전체', ...BASES].map((b, i) => (
              <button key={b} type="button" className="a-filter-btn" aria-pressed={base === b} onClick={() => setBase(b)}>
                {b}
                <Loop key={base === b ? `f-${b}` : 'off'} on={base === b} seed={i + 2} className="a-filter-loop" />
              </button>
            ))}
          </div>
        </header>
        <ol className="a-contact">
          {works.map((c) => (
            <li key={c.slug} className="a-frame">
              <Link to={`/cocktails/${c.slug}`} className="a-frame-link">
                <Photo className="a-frame-photo" src={c.photo} alt="" />
                <span className="a-frame-no">{String(COCKTAILS.indexOf(c) + 1).padStart(2, '0')}</span>
                <span className="a-frame-name">{c.ko}</span>
                <span className="a-frame-meta">
                  {c.base} · {c.abv}% · {c.era}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section ref={notesRef} className="a-notes" data-inked={inked || undefined} aria-labelledby="a-notes-title">
        <h2 id="a-notes-title" className="a-h2">
          바 노트
        </h2>
        <ol className="a-note-list">
          {POSTS.slice(0, 4).map((p, i) => (
            <li key={p.id} className="a-note-row">
              <Link to={`/community/posts/${p.id}`} className="a-note-link">
                <span className="a-note-board">{p.board}</span>
                <span className="a-note-title">{p.title}</span>
                <span className="a-note-excerpt">{p.excerpt}</span>
                <span className="a-note-by">
                  {p.author} · {p.ago}
                </span>
              </Link>
              {p.role === '전문가' && (
                <span className="a-note-margin" aria-hidden="true">
                  <Arrow delay={i * 180} />
                  <Note tilt={-8} delay={i * 180 + 300}>
                    전문가 글
                  </Note>
                </span>
              )}
            </li>
          ))}
        </ol>
        <Link className="a-more-link" to="/community">
          노트 전체 →
        </Link>
      </section>
    </Screen>
  )
}

const TASTES = Object.keys(TASTE_LABEL) as TasteKey[]

/** 바를 긋는 셈 — 네 줄을 세우고 다섯째는 사선으로 묶는다 (손으로 세는 방식) */
function Tally({ value }: { value: number }) {
  return (
    <span className="a-tally" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((k) => (
        <i key={k} data-on={k < value || undefined} style={{ '--k': k } as CSSProperties} />
      ))}
    </span>
  )
}

export function ArchiveDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const no = COCKTAILS.indexOf(c) + 1
  const [have, setHave] = useState<ReadonlySet<string>>(() => new Set(c.ingredients.filter((i) => ME.bar.includes(i.name)).map((i) => i.name)))
  const [done, setDone] = useState<ReadonlySet<number>>(new Set())
  const [lastSlug, setLastSlug] = useState(c.slug)
  if (lastSlug !== c.slug) {
    setLastSlug(c.slug)
    setHave(new Set(c.ingredients.filter((i) => ME.bar.includes(i.name)).map((i) => i.name)))
    setDone(new Set())
  }
  const next = c.steps.findIndex((_, i) => !done.has(i))
  const stepsRef = useRef<HTMLOListElement>(null)
  const pointer = usePointerTo(stepsRef, next)
  const [photoRef, inked] = useInked<HTMLDivElement>()
  const related = COCKTAILS.filter((x) => x.slug !== c.slug && x.base === c.base).concat(COCKTAILS.filter((x) => x.base !== c.base)).slice(0, 4)

  function toggle<T>(set: ReadonlySet<T>, value: T): Set<T> {
    const n = new Set(set)
    if (n.has(value)) n.delete(value)
    else n.add(value)
    return n
  }

  return (
    <Screen name="detail">
      <header className="a-detail-head">
        <span className="a-label">
          No. {String(no).padStart(2, '0')} / {COCKTAILS.length}
        </span>
        <h1 className="a-detail-name">{c.ko}.</h1>
        <span className="a-detail-en">{c.en}</span>
        <span className="a-year">({c.era})</span>
      </header>

      <div className="a-detail-body">
        <div ref={photoRef} className="a-detail-figure" data-inked={inked || undefined}>
          <Photo className="a-detail-photo" src={c.photo} alt={`${c.ko} 한 잔`} eager />
          <Loop on={inked} seed={no} delay={400} className="a-detail-loop" />
          <span className="a-detail-mark" aria-hidden="true">
            <Arrow delay={900} />
            <Note tilt={-7} delay={1200}>
              {c.glass}, {c.place}에서
            </Note>
          </span>
          <p className="a-detail-caption">
            {c.base} · {c.abv}% · {c.ml} ml · 평점 {c.rating} ({c.reviews})
          </p>
        </div>

        <div className="a-detail-notes">
          <p className="a-detail-story">{c.note}</p>

          <section aria-labelledby="a-ing">
            <h2 id="a-ing" className="a-h3">
              재료 <span className="a-count">{have.size} / {c.ingredients.length} 있음</span>
            </h2>
            <p className="a-hint">가진 재료에 동그라미를 치세요</p>
            <ul className="a-ing-list">
              {c.ingredients.map((ing, i) => (
                <li key={ing.name}>
                  <button type="button" className="a-ing" aria-pressed={have.has(ing.name)} onClick={() => setHave((s) => toggle(s, ing.name))}>
                    <span className="a-ing-name">
                      {ing.name}
                      <Loop key={have.has(ing.name) ? 'on' : 'off'} on={have.has(ing.name)} seed={i + no} className="a-ing-loop" />
                    </span>
                    <span className="a-ing-amount">{ing.amount}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="a-steps" className="a-steps-wrap">
            <h2 id="a-steps" className="a-h3">
              만드는 법{' '}
              <span className="a-count" aria-live="polite">
                {next === -1 ? '다 만들었어요' : `${done.size} / ${c.steps.length}`}
              </span>
            </h2>
            <p className="a-hint">한 단계 끝내면 눌러서 지우세요</p>
            <div className="a-steps-board">
              <svg
                className="a-step-pointer"
                viewBox="0 0 40 24"
                aria-hidden="true"
                data-visible={pointer.visible || undefined}
                style={{ '--top': `${pointer.top}px` } as CSSProperties}
              >
                <path d="M2 13 C12 11 22 12 34 12 M26 5 L35 12 L27 19" pathLength={1} />
              </svg>
              <ol ref={stepsRef} className="a-step-list">
                {c.steps.map((s, i) => (
                  <li key={s.text}>
                    <button type="button" className="a-step" aria-pressed={done.has(i)} onClick={() => setDone((d) => toggle(d, i))}>
                      <span className="a-step-no">{i + 1}.</span>
                      <span className="a-step-text">
                        {s.text}
                        <Strike on={done.has(i)} />
                      </span>
                      <span className="a-step-sec">{s.sec}″</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section aria-labelledby="a-taste">
            <h2 id="a-taste" className="a-h3">
              맛
            </h2>
            <dl className="a-taste">
              {TASTES.map((k) => (
                <div key={k} className="a-taste-row">
                  <dt>{TASTE_LABEL[k]}</dt>
                  <dd>
                    <Tally value={c.taste[k]} />
                    <span className="k-sr">5 중 {c.taste[k]}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      <section className="a-related" aria-labelledby="a-related-title">
        <h2 id="a-related-title" className="a-h2">
          같이 꽂혀 있던 것
        </h2>
        <ol className="a-contact a-contact--small">
          {related.map((r) => (
            <li key={r.slug} className="a-frame">
              <Link to={`/cocktails/${r.slug}`} className="a-frame-link">
                <Photo className="a-frame-photo" src={r.photo} alt="" />
                <span className="a-frame-no">{String(COCKTAILS.indexOf(r) + 1).padStart(2, '0')}</span>
                <span className="a-frame-name">{r.ko}</span>
                <span className="a-frame-meta">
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
