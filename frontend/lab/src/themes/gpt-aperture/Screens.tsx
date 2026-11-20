import { useId, useState } from 'react'
import { Link, useParams } from 'react-router'
import { COCKTAILS, findCocktail, type Cocktail } from '../../data/cocktails'
import { Screen, TasteMeter } from '../../site/kit'
import { usePageLayout } from '../../site/usePageLayout'
import { useCalm } from '../../site/motion'
import { LensChoices } from './Choices'
import { GlassNav } from '@ds/glass/GlassNav'
import { useRecipeSections } from './useRecipeSections'
const PICKS = ['negroni', 'mojito', 'margarita', 'old-fashioned'].map(findCocktail)
function Frame({ c, calm, animated = false }: { c: Cocktail; calm: boolean; animated?: boolean }) {
  return (
    <div className="ap-film" data-calm={calm} data-animate={animated}>
      <img key={c.slug} src={c.photo} alt={c.ko + ' — ' + c.glass} />
      <span className="ap-giant" aria-hidden>
        {c.en}
      </span>
      <span className="ap-frame-no" aria-hidden>
        {c.era} / {c.place}
      </span>
    </div>
  )
}
export function ApertureHome() {
  const [selected, setSelected] = useState(0)
  const [animated, setAnimated] = useState(false)
  const c = PICKS[selected]!
  const id = useId()
  const calm = useCalm()
  return (
    <Screen name="home">
      <header className="ap-lead">
        <p>THE OPEN FRAME / 네 개의 장면</p>
        <div>
          <h1>{c.ko}</h1>
          <p>
            {c.base} · {c.abv}% · {c.ml} ml
          </p>
        </div>
        <Link className="ap-cta" to={'/cocktails/' + c.slug}>
          이 잔 만들기 ↗
        </Link>
      </header>
      <section className="ap-stage" role="tabpanel" id={id} aria-label="선택한 칵테일">
        <Frame c={c} calm={calm} animated={animated} />
        <div className="ap-seam">
          <span>
            {c.base} · {c.abv}%<br />
            {c.glass}
          </span>
          <LensChoices
            items={PICKS.map((x) => x.ko)}
            value={selected}
            onChange={(next) => {
              setAnimated(true)
              setSelected(next)
            }}
            label="오늘의 장면"
            panelId={id}
            className="ap-choices"
          />
        </div>
      </section>
      <section className="ap-afterword">
        <p>
          {c.place}
          <br />
          {c.era}
        </p>
        <div>
          <h2>{c.en}</h2>
          <p>{c.note}</p>
          <Link className="ap-cta" to="/cocktails">
            전체 도감 보기 →
          </Link>
        </div>
      </section>
    </Screen>
  )
}
export function ApertureCatalog() {
  const [query, setQuery] = useState('')
  const layout = usePageLayout('cocktails')
  const list = COCKTAILS.filter((c) =>
    (c.ko + c.en + c.base).toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <Screen name="cocktails" layout={layout}>
      <div className="ap-catalog" data-layout={layout}>
        <header className="ap-finder">
          <p>INDEX / 12</p>
          <h1>칵테일 도감</h1>
          <label>
            이름 또는 기주
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="네그로니, 진…"
            />
          </label>
          <p role="status">{list.length}개의 장면</p>
        </header>
        <div className="ap-contact">
          {list.map((c, i) => (
            <Link key={c.slug} className="ap-contact-frame" to={'/cocktails/' + c.slug}>
              <img src={c.photo} alt="" />
              <div>
                <span className="ap-contact-no">{String(i + 1).padStart(2, '0')}</span>
                <h2>{c.ko}</h2>
                <p>
                  {c.en} / {c.base} / {c.abv}%
                </p>
              </div>
            </Link>
          ))}
          {!list.length && <p>맞는 장면이 없습니다. 이름이나 기주를 바꿔 보세요.</p>}
        </div>
      </div>
    </Screen>
  )
}
export function ApertureDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  return <ApertureRecipe key={c.slug} c={c} />
}
function ApertureRecipe({ c }: { c: Cocktail }) {
  const [servings, setServings] = useState(1)
  const calm = useCalm()
  const id = useId()
  const { active, registerHeading, jump } = useRecipeSections()
  const labels = ['재료', '만드는 법', '맛']
  return (
    <Screen name="detail">
      <Link className="ap-cta" to="/cocktails">
        ← 도감
      </Link>
      <div className="ap-reading">
        <aside className="ap-still">
          <Frame c={c} calm={calm} />
          <GlassNav activeKey={active} className="ap-choices" aria-label="레시피 목차">
            {labels.map((label, i) => (
              <a
                key={label}
                href={'#' + id + '-' + i}
                aria-current={active === i ? 'location' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  jump(i)
                }}
              >
                {label}
              </a>
            ))}
          </GlassNav>
        </aside>
        <article className="ap-reading-paper">
          <p>
            {c.era} / {c.place}
          </p>
          <h1>{c.ko}</h1>
          <p>
            {c.en} · {c.abv}%
          </p>
          <p className="ap-note">{c.note}</p>
          <section className="ap-recipe-section" aria-labelledby={id + '-0'}>
            <h2
              id={id + '-0'}
              tabIndex={-1}
              ref={(node) => {
                registerHeading(0, node)
              }}
            >
              재료
            </h2>
            <div className="ap-count" role="group" aria-label="잔 수">
              <button
                onClick={() => setServings((n) => n - 1)}
                disabled={servings === 1}
                aria-label="한 잔 줄이기"
              >
                −
              </button>
              <output aria-live="polite">
                {servings}잔 / {c.ml * servings} ml
              </output>
              <button
                onClick={() => setServings((n) => n + 1)}
                disabled={servings === 4}
                aria-label="한 잔 늘리기"
              >
                +
              </button>
            </div>
            <dl className="ap-measures">
              {c.ingredients.map((x) => (
                <div key={x.name}>
                  <dt>{x.name}</dt>
                  <dd>{x.ml !== undefined ? x.ml * servings + ' ml' : x.amount}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="ap-recipe-section" aria-labelledby={id + '-1'}>
            <h2
              id={id + '-1'}
              tabIndex={-1}
              ref={(node) => {
                registerHeading(1, node)
              }}
            >
              만드는 법
            </h2>
            <ol className="ap-directions">
              {c.steps.map((s, i) => (
                <li key={s.text}>
                  <span>0{i + 1}</span>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </section>
          <section className="ap-recipe-section" aria-labelledby={id + '-2'}>
            <h2
              id={id + '-2'}
              tabIndex={-1}
              ref={(node) => {
                registerHeading(2, node)
              }}
            >
              맛
            </h2>
            <TasteMeter cocktail={c} />
          </section>
        </article>
      </div>
    </Screen>
  )
}
