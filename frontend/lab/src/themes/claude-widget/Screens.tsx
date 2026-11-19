import { ArrowLeft, ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { COCKTAILS, findCocktail } from '../../data/cocktails'
import { ME, POSTS } from '../../data/community'
import { Screen, TasteMeter } from '../../site/kit'
import { MELT_FILTER, useBackdrop } from './backdrop'
import { useStack } from './hooks'
import { Chevrons, Digits, MeltPhoto, RecipePlayer } from './parts'

const STACK = ['negroni', 'aperol-spritz', 'mojito', 'espresso-martini', 'margarita', 'manhattan'].map((s) => findCocktail(s))
const READY = COCKTAILS.filter((c) => c.ingredients.filter((i) => i.ml !== undefined).every((i) => ME.bar.includes(i.name)))

/**
 * 홈 = 사진 위 위젯 보드 (liquidglassdesign: Smart Stack Concept · Audio Player Card · iOS 26 Buttons).
 * 스마트 스택을 넘기면 뒤 사진이 그 잔으로 겹쳐 바뀌고, 플레이어도 그 잔을 싣는다 — 위젯 셋이 한 잔을 함께 본다.
 */
export function WidgetHome() {
  const { slug, setSlug } = useBackdrop()
  const listRef = useRef<HTMLOListElement>(null)
  const onSettle = useCallback((i: number) => setSlug(STACK[i]?.slug ?? 'negroni'), [setSlug])
  const { index, go } = useStack(listRef, onSettle)
  const c = findCocktail(slug)
  const latest = POSTS[0]

  return (
    <Screen name="home">
      <h1 className="k-sr">콕텔로 — 오늘의 위젯</h1>
      <div className="w-board">
        <Glass as="section" variant="sheet" className="w-widget w-widget--player" aria-label={`${c.ko} 따라 만들기`}>
          <RecipePlayer c={c} />
        </Glass>

        <Glass as="section" variant="sheet" className="w-widget w-widget--stack" aria-label="오늘의 잔 넘겨 보기">
          <ol ref={listRef} className="w-stack" tabIndex={0} aria-label={`${STACK.length}잔 중 ${index + 1}번째`}>
            {STACK.map((s, i) => (
              <li key={s.slug} className="w-stack-item" style={{ zIndex: i + 1 }}>
                <Link to={`/cocktails/${s.slug}`} className="w-stack-link" tabIndex={i === index ? 0 : -1}>
                  <MeltPhoto src={s.photo} alt="" className="w-stack-photo">
                    <span className="w-melt-name">{s.ko}</span>
                    <span className="w-melt-meta">
                      {s.base} · {s.abv}% · {s.era}
                    </span>
                    <span className="w-melt-more">{s.note}</span>
                  </MeltPhoto>
                </Link>
              </li>
            ))}
          </ol>
          <div className="w-stack-nav">
            <button type="button" className="w-icon-btn" aria-label="이전 잔" disabled={index === 0} onClick={() => go(index - 1)}>
              <ChevronUp aria-hidden="true" size={18} />
            </button>
            <span className="w-stack-dots" aria-hidden="true">
              {STACK.map((s, i) => (
                <i key={s.slug} data-on={i === index || undefined} />
              ))}
            </span>
            <button type="button" className="w-icon-btn" aria-label="다음 잔" disabled={index === STACK.length - 1} onClick={() => go(index + 1)}>
              <ChevronDown aria-hidden="true" size={18} />
            </button>
          </div>
        </Glass>

        <Glass as="section" variant="sheet" className="w-widget w-widget--bar" aria-label="내 바와 커뮤니티">
          <div className="w-bar">
            <p className="w-widget-label">내 바</p>
            <p className="w-bar-count">
              <Digits value={ME.bar.length} />
              <span>가지 재료로</span>
              <Digits value={READY.length} />
              <span>잔</span>
            </p>
            <ul className="w-bar-faces">
              {READY.map((r) => (
                <li key={r.slug}>
                  <Link to={`/cocktails/${r.slug}`} aria-label={r.ko} className="w-face">
                    <img src={r.photo} alt="" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/recommend" className="w-cta">
              내 재료로 추천 <Chevrons />
            </Link>
          </div>
          {latest && (
            <Link to={`/community/posts/${latest.id}`} className="w-board-post">
              <span className="w-widget-label">커뮤니티 · {latest.board}</span>
              <span className="w-board-title">{latest.title}</span>
              <span className="w-board-by">
                {latest.author} · {latest.ago}
              </span>
            </Link>
          )}
        </Glass>
      </div>
    </Screen>
  )
}

/**
 * 상세 = 화면 가득한 사진 + 그 사진이 녹아 된 이름띠 + 이음매의 잔 수 조절 + 유리 레시피 시트.
 * 이름띠 안의 녹은 사진은 뒤 사진과 같은 자리에 고정되어 있어(띠만 움직이고 사진은 그대로), 스크롤하면
 * 띠가 사진 위를 미끄러지며 지나가는 곳마다 그 자리 색으로 녹는다. 잔 수를 바꾸면 분량이 굴러 바뀐다.
 */
export function WidgetDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const { setSlug } = useBackdrop()
  const [glasses, setGlasses] = useState(1)
  const [lastSlug, setLastSlug] = useState(c.slug)
  if (lastSlug !== c.slug) {
    setLastSlug(c.slug)
    setGlasses(1)
  }
  useEffect(() => {
    setSlug(c.slug)
  }, [c.slug, setSlug])

  return (
    <Screen name="detail">
      <div className="w-hero">
        <Link className="w-back" to="/cocktails" aria-label="도감으로">
          <ArrowLeft aria-hidden="true" size={22} />
        </Link>
        <header className="w-band">
          <span className="w-band-melt" aria-hidden="true">
            <img src={c.photo} alt="" style={{ filter: `url(#${MELT_FILTER}) saturate(1.25) brightness(0.8)` }} />
          </span>
          <span className="w-band-text">
            <span className="w-melt-meta">
              {c.base} · {c.glass} · {c.place}, {c.era}
            </span>
            <h1 className="w-band-name">{c.ko}</h1>
            <span className="w-melt-meta">{c.en}</span>
          </span>
        </header>
      </div>

      <div className="w-recipe">
        <Glass variant="control" className="w-seam" role="group" aria-label="잔 수">
          <button type="button" className="w-icon-btn" aria-label="한 잔 줄이기" disabled={glasses <= 1} onClick={() => setGlasses((n) => Math.max(1, n - 1))}>
            <Minus aria-hidden="true" size={18} />
          </button>
          <output className="w-seam-count" aria-live="polite">
            <Digits value={glasses} />잔
          </output>
          <button type="button" className="w-icon-btn" aria-label="한 잔 늘리기" disabled={glasses >= 8} onClick={() => setGlasses((n) => Math.min(8, n + 1))}>
            <Plus aria-hidden="true" size={18} />
          </button>
        </Glass>

        <Glass as="section" variant="sheet" className="w-sheet" aria-label={`${c.ko} 레시피`}>
          <p className="w-sheet-note">{c.note}</p>
          <dl className="w-facts">
            <div>
              <dt>도수</dt>
              <dd>{c.abv}%</dd>
            </div>
            <div>
              <dt>한 잔</dt>
              <dd>{c.ml} ml</dd>
            </div>
            <div>
              <dt>평점</dt>
              <dd>
                {c.rating} <small>({c.reviews})</small>
              </dd>
            </div>
          </dl>

          <h2 className="w-sheet-h">재료 · {glasses}잔</h2>
          <ul className="w-ing">
            {c.ingredients.map((i) => (
              <li key={i.name}>
                <span>{i.name}</span>
                <span className="w-ing-amount">
                  {i.ml !== undefined ? (
                    <>
                      <Digits value={i.ml * glasses} />
                      <small>ml</small>
                    </>
                  ) : (
                    i.amount
                  )}
                </span>
              </li>
            ))}
          </ul>

          <h2 className="w-sheet-h">따라 만들기</h2>
          <RecipePlayer c={c} />

          <h2 className="w-sheet-h">맛</h2>
          <TasteMeter cocktail={c} />
        </Glass>
      </div>
    </Screen>
  )
}
