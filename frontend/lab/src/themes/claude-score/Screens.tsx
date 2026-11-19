import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { COCKTAILS, findCocktail, TASTE_LABEL, totalSeconds, withObject, type TasteKey } from '../../data/cocktails'
import { POSTS } from '../../data/community'
import { Photo, Screen } from '../../site/kit'
import { Lane, ScorePlayer } from './parts'

/** 맛 값을 셈여림으로 — 0 없음 · 1 pp · 2 p · 3 mf · 4 f · 5 ff */
const DYNAMICS = ['—', 'pp', 'p', 'mf', 'f', 'ff'] as const

export function ScoreHome() {
  const today = findCocktail('negroni')
  return (
    <Screen name="home">
      <section className="s-today" aria-labelledby="s-today-title">
        <p className="s-eyebrow">오늘의 지시문</p>
        <h1 id="s-today-title" className="s-title">
          {withObject(today.ko)} 위한 지시문
          <span className="s-title-sub">
            {totalSeconds(today)}초, 한 사람 · {today.en}, {today.era}
          </span>
        </h1>
        <ol className="s-big-steps">
          {today.steps.map((s, i) => (
            <li key={s.text}>
              <span className="s-big-no">{i + 1}</span>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
        <Link className="k-btn" data-tone="primary" to={`/cocktails/${today.slug}`}>
          수행하기
        </Link>
      </section>

      <section className="s-book" aria-labelledby="s-book-title">
        <header className="s-sec-head">
          <h2 id="s-book-title">악보 {COCKTAILS.length}편</h2>
          <p>칸 길이 = 재료 비율 · 오른쪽 = 수행 시간</p>
          <Link to="/cocktails">전체</Link>
        </header>
        <ol className="s-rows">
          {COCKTAILS.slice(0, 8).map((c, i) => (
            <li key={c.slug}>
              <Link className="s-row" to={`/cocktails/${c.slug}`}>
                <span className="s-row-no">{String(i + 1).padStart(2, '0')}</span>
                <Photo className="s-row-photo" src={c.photo} alt="" ratio="1 / 1" />
                <span className="s-row-name">
                  {c.ko}
                  <span>{c.en}</span>
                </span>
                <Lane c={c} />
                <span className="s-row-time">
                  {totalSeconds(c)}″<span>{c.abv}%</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="s-book" aria-labelledby="s-resp-title">
        <header className="s-sec-head">
          <h2 id="s-resp-title">응답</h2>
          <p>커뮤니티 — 지시문을 해 본 사람들의 기록</p>
          <Link to="/community">전체</Link>
        </header>
        <ol className="s-responses">
          {POSTS.slice(0, 4).map((p) => (
            <li key={p.id}>
              <Link className="s-response" to={`/community/posts/${p.id}`}>
                <span className="s-response-kind">{p.board === '질문' ? 'Q.' : '—'}</span>
                <span className="s-response-title">{p.title}</span>
                <span className="s-response-by">
                  {p.author}
                  {p.role === '전문가' && <span className="k-badge">전문가</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </Screen>
  )
}

export function ScoreDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const keys = Object.keys(TASTE_LABEL) as TasteKey[]
  return (
    <Screen name="detail">
      <Link className="k-back" to="/cocktails">
        <ArrowLeft aria-hidden="true" size={18} /> 악보 목록
      </Link>
      <header className="s-detail-head">
        <Photo className="s-detail-photo" src={c.photo} alt={`${c.ko} 한 잔`} ratio="1 / 1" eager />
        <div>
          <p className="s-eyebrow">
            {c.base} · {c.glass} · {c.ml} ml · {c.abv}%
          </p>
          <h1 className="s-title">
            {withObject(c.ko)} 위한 지시문
            <span className="s-title-sub">
              {totalSeconds(c)}초, 한 사람 · {c.en}, {c.era} · {c.place}
            </span>
          </h1>
        </div>
      </header>

      <ScorePlayer c={c} />

      <section className="s-book" aria-labelledby="s-parts">
        <header className="s-sec-head">
          <h2 id="s-parts">편성</h2>
          <p>재료 = 악기. 칸 길이는 한 잔 안의 비율</p>
        </header>
        <Lane c={c} />
        <ul className="s-parts">
          {c.ingredients.map((i) => (
            <li key={i.name}>
              <span>{i.name}</span>
              <span className="s-dots" aria-hidden="true" />
              <span>{i.amount}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="s-book" aria-labelledby="s-dyn">
        <header className="s-sec-head">
          <h2 id="s-dyn">셈여림</h2>
          <p>맛의 세기를 악보의 셈여림으로 (pp 여림 — ff 셈)</p>
        </header>
        <dl className="s-dynamics">
          {keys.map((k) => (
            <div key={k}>
              <dt>{TASTE_LABEL[k]}</dt>
              <dd>
                <span aria-hidden="true">{DYNAMICS[c.taste[k]] ?? '—'}</span>
                <span className="k-sr">5 중 {c.taste[k]}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="s-note-line">{c.note}</p>
      </section>
    </Screen>
  )
}
