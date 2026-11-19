import { Heart, Play, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BASES, COCKTAILS, findCocktail, MOODS, totalSeconds, type Cocktail } from '../../data/cocktails'
import { POSTS } from '../../data/community'
import { CardGrid, Photo, PostRow, RatioBar, Screen, SectionHead, TasteMeter } from '../kit'
import { usePageLayout } from '../usePageLayout'

/** 기본 화면 — 후보가 screens로 바꾸지 않으면 이 마크업을 후보 CSS가 다시 그린다 */
export function HomeScreen() {
  const today = findCocktail('negroni')
  const [mood, setMood] = useState<string>(MOODS[0])
  const moodItems = COCKTAILS.filter((c) => c.moods.includes(mood)).slice(0, 4)
  return (
    <Screen name="home">
      <section className="k-hero" aria-labelledby="hero-name">
        <Photo className="k-hero-photo" src={today.photo} alt={`${today.ko} 한 잔`} eager />
        <div className="k-hero-text">
          <span className="k-eyebrow">오늘의 한 잔</span>
          <h1 id="hero-name" className="k-hero-name">
            {today.ko}
          </h1>
          <span className="k-hero-en">
            {today.en}, {today.era} · {today.place}
          </span>
          <p className="k-hero-note">{today.note}</p>
          <Link className="k-btn" data-tone="primary" to={`/cocktails/${today.slug}`}>
            레시피 보기
          </Link>
        </div>
      </section>

      <section className="k-section k-section--mood">
        <SectionHead no="01" title="지금 어울리는" sub="분위기를 고르면 바로 바뀝니다" />
        <div className="k-chips" role="group" aria-label="분위기">
          {MOODS.map((m) => (
            <button key={m} type="button" className="k-chip" aria-pressed={m === mood} onClick={() => setMood(m)}>
              {m}
            </button>
          ))}
        </div>
        <CardGrid items={moodItems} className="k-grid--row" />
      </section>

      <section className="k-section k-section--catalog">
        <SectionHead no="02" title="도감" sub={`클래식 ${COCKTAILS.length}잔`} more={{ to: '/cocktails', label: '전체 보기' }} />
        <CardGrid items={COCKTAILS.slice(0, 6)} />
      </section>

      <section className="k-section k-section--community">
        <SectionHead no="03" title="커뮤니티" sub="바텐더와 홈텐더의 기록" more={{ to: '/community', label: '더 보기' }} />
        <div className="k-posts">
          {POSTS.slice(0, 3).map((p) => (
            <PostRow key={p.id} post={p} />
          ))}
        </div>
      </section>
    </Screen>
  )
}

type Sort = '인기' | '도수' | '이름'

export function CocktailsScreen() {
  const layout = usePageLayout('cocktails')
  const [query, setQuery] = useState('')
  const [base, setBase] = useState<string | null>(null)
  const [sort, setSort] = useState<Sort>('인기')
  const items = useMemo(() => {
    const list = COCKTAILS.filter(
      (c) => (base === null || c.base === base) && (query === '' || `${c.ko} ${c.en}`.toLowerCase().includes(query.toLowerCase())),
    )
    const by: Record<Sort, (a: Cocktail, b: Cocktail) => number> = {
      인기: (a, b) => b.reviews - a.reviews,
      도수: (a, b) => b.abv - a.abv,
      이름: (a, b) => a.ko.localeCompare(b.ko, 'ko'),
    }
    return [...list].sort(by[sort])
  }, [query, base, sort])

  return (
    <Screen name="cocktails" layout={layout}>
      <header className="k-page-head">
        <h1 className="k-page-title">도감</h1>
        <p className="k-page-sub">클래식 칵테일 {COCKTAILS.length}잔 · 이름 · 기주 · 도수로 찾기</p>
      </header>
      <div className="k-toolbar">
        <label className="k-search">
          <Search aria-hidden="true" size={20} />
          <span className="k-sr">칵테일 검색</span>
          <input type="search" placeholder="네그로니, Negroni…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="k-chips" role="group" aria-label="기주">
          <button type="button" className="k-chip" aria-pressed={base === null} onClick={() => setBase(null)}>
            전체
          </button>
          {BASES.map((b) => (
            <button key={b} type="button" className="k-chip" aria-pressed={base === b} onClick={() => setBase(b)}>
              {b}
            </button>
          ))}
        </div>
        <div className="k-segment" role="group" aria-label="정렬">
          {(['인기', '도수', '이름'] as Sort[]).map((s) => (
            <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)}>
              {s}순
            </button>
          ))}
        </div>
      </div>
      <p className="k-count" aria-live="polite">
        {items.length}잔
      </p>
      {items.length > 0 ? (
        <CardGrid items={items} className="k-grid--catalog" />
      ) : (
        <p className="k-empty">찾는 칵테일이 없어요. 다른 이름이나 기주로 찾아보세요.</p>
      )}
    </Screen>
  )
}

export function DetailScreen() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const [saved, setSaved] = useState(false)
  const related = COCKTAILS.filter((x) => x.slug !== c.slug && x.base === c.base).slice(0, 3)
  return (
    <Screen name="detail">
      <div className="k-detail">
        <Photo className="k-detail-photo" src={c.photo} alt={`${c.ko} 한 잔`} eager />
        <div className="k-detail-head">
          <span className="k-eyebrow">
            {c.base} 베이스 · {c.glass}
          </span>
          <h1 className="k-detail-name">{c.ko}</h1>
          <span className="k-detail-en">
            {c.en}, {c.era} · {c.place}
          </span>
          <p className="k-detail-note">{c.note}</p>
          <dl className="k-facts">
            <div>
              <dt>도수</dt>
              <dd>{c.abv}%</dd>
            </div>
            <div>
              <dt>용량</dt>
              <dd>{c.ml} ml</dd>
            </div>
            <div>
              <dt>평점</dt>
              <dd>
                {c.rating} <span className="k-dim">({c.reviews})</span>
              </dd>
            </div>
          </dl>
          <div className="k-actions">
            <a className="k-btn" data-tone="primary" href="#steps">
              <Play aria-hidden="true" size={18} /> 따라 만들기 · {totalSeconds(c)}초
            </a>
            <button type="button" className="k-btn" data-tone="quiet" aria-pressed={saved} onClick={() => setSaved((v) => !v)}>
              <Heart aria-hidden="true" size={18} /> {saved ? '저장됨' : '즐겨찾기'}
            </button>
          </div>
        </div>
      </div>

      <section className="k-section k-section--ingredients">
        <SectionHead no="01" title="재료" sub={`${c.ml} ml 한 잔 기준`} />
        <RatioBar cocktail={c} labels />
        <ul className="k-ingredients">
          {c.ingredients.map((i) => (
            <li key={i.name}>
              <span className="k-ing-name">{i.name}</span>
              <span className="k-ing-amount">{i.amount}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="k-section k-section--steps" id="steps">
        <SectionHead no="02" title="만드는 법" sub={`${c.steps.length}단계 · 약 ${totalSeconds(c)}초`} />
        <ol className="k-steps">
          {c.steps.map((s, i) => (
            <li key={s.text} className="k-step">
              <span className="k-step-no">{i + 1}</span>
              <span className="k-step-text">{s.text}</span>
              <span className="k-step-sec">{s.sec}초</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="k-section k-section--taste">
        <SectionHead no="03" title="맛" />
        <TasteMeter cocktail={c} />
        <div className="k-tags">
          {c.moods.map((m) => (
            <span key={m} className="k-tag">
              {m}
            </span>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="k-section k-section--related">
          <SectionHead no="04" title={`같은 ${c.base} 베이스`} />
          <CardGrid items={related} className="k-grid--row" />
        </section>
      )}
    </Screen>
  )
}
