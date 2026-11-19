import { ArrowLeft, Play } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { COCKTAILS, findCocktail, totalSeconds } from '../../data/cocktails'
import { POSTS } from '../../data/community'
import { Screen, TasteMeter } from '../../site/kit'
import { RoomHead, Vitrine, WallLabel, Works } from './parts'

export function GalleryHome() {
  const featured = findCocktail('negroni')
  const works = COCKTAILS.filter((c) => c.slug !== featured.slug).slice(0, 7)
  return (
    <Screen name="home">
      <header className="g-show">
        <p className="g-show-eyebrow">상설 전시</p>
        <h1 className="g-show-title">클래식 칵테일 {COCKTAILS.length}점</h1>
        <p className="g-show-dates">2026. 11. 17 — 계속</p>
      </header>

      <section className="g-feature" aria-label="오늘의 작품">
        <Vitrine c={featured} eager />
        <WallLabel c={featured} more />
      </section>

      <section className="g-room">
        <RoomHead no="02" title="전시실" more={{ to: '/cocktails', label: `전체 ${COCKTAILS.length}점` }} />
        <Works items={works} start={2} />
      </section>

      <section className="g-room">
        <RoomHead no="04" title="강연과 기록" more={{ to: '/community', label: '전체 보기' }} />
        <ol className="g-talks">
          {POSTS.slice(0, 4).map((p) => (
            <li key={p.id}>
              <Link className="g-talk" to={`/community/posts/${p.id}`}>
                <span className="g-talk-board">{p.board}</span>
                <span className="g-talk-title">{p.title}</span>
                <span className="g-talk-by">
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

const ROOMS = ['재료', '만드는 법', '맛'] as const

export function GalleryDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const [room, setRoom] = useState(0)
  const related = COCKTAILS.filter((x) => x.slug !== c.slug && x.base === c.base).slice(0, 4)
  return (
    <Screen name="detail">
      <Link className="k-back" to="/cocktails">
        <ArrowLeft aria-hidden="true" size={18} /> 전시실
      </Link>
      <section className="g-feature g-feature--detail" aria-label={`${c.ko} 작품`}>
        <Vitrine c={c} eager />
        <div className="g-side">
          <WallLabel c={c} as="h1" />
          <div className="g-rooms" role="tablist" aria-label="작품 안내">
            {ROOMS.map((r, i) => (
              <button
                key={r}
                id={`g-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={room === i}
                aria-controls="g-panel"
                className="g-rooms-tab"
                onClick={() => setRoom(i)}
              >
                <span className="g-rooms-no">{i + 1}</span>
                {r}
              </button>
            ))}
          </div>
          <div className="g-panel" id="g-panel" role="tabpanel" aria-labelledby={`g-tab-${room}`}>
            {room === 0 && (
              <ul className="k-ingredients">
                {c.ingredients.map((i) => (
                  <li key={i.name}>
                    <span>{i.name}</span>
                    <span className="k-ing-amount">{i.amount}</span>
                  </li>
                ))}
              </ul>
            )}
            {room === 1 && (
              <ol className="g-steps">
                {c.steps.map((s, i) => (
                  <li key={s.text}>
                    <span className="g-steps-no">{i + 1}</span>
                    <span>{s.text}</span>
                  </li>
                ))}
              </ol>
            )}
            {room === 2 && <TasteMeter cocktail={c} />}
          </div>
          <button type="button" className="g-audio" onClick={() => setRoom(1)}>
            <Play aria-hidden="true" size={16} /> 따라 만들기 · {c.steps.length}단계 {totalSeconds(c)}초
          </button>
        </div>
      </section>

      {related.length > 0 && (
        <section className="g-room">
          <RoomHead no="02" title={`같은 전시실 — ${c.base}`} />
          <Works items={related} />
        </section>
      )}
    </Screen>
  )
}
