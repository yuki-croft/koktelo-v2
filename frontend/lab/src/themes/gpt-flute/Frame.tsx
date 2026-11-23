import { useState, type ReactNode } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { MoveHorizontal } from 'lucide-react'
import { Glass } from '@ds/glass/Glass'
import { NAV } from '../../site/nav'
import { findCocktail, type Cocktail } from '../../data/cocktails'
import { Screen } from '../../site/kit'
import './frame.css'

export function StudioShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="opt-header">
        <Link className="opt-brand" to="/">
          콕텔로
        </Link>
        <nav aria-label="주 메뉴">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/login">로그인</Link>
      </header>
      <main>{children}</main>
    </>
  )
}

export function Recipe({ drink, count = 1 }: { drink: Cocktail; count?: number }) {
  return (
    <div className="opt-recipe">
      <section>
        <h2>재료</h2>
        <dl>
          {drink.ingredients.map((i) => (
            <div key={i.name}>
              <dt>{i.name}</dt>
              <dd>
                {i.ml === undefined
                  ? count > 1
                    ? `잔마다 ${i.amount}`
                    : i.amount
                  : `${i.ml * count} ml`}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h2>만드는 법</h2>
        <ol>
          {drink.steps.map((step) => (
            <li key={step.text}>{step.text}</li>
          ))}
        </ol>
      </section>
    </div>
  )
}

const collection = ['aperol-spritz', 'mojito', 'espresso-martini'].map(findCocktail)
function FluteView({
  drink,
  detail = false,
  children,
}: {
  drink: Cocktail
  detail?: boolean
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Screen name={detail ? 'detail' : 'home'}>
      <div className="fl-spread">
        <div className="fl-copy">
          <p className="opt-place">
            {drink.place} · {drink.era}
          </p>
          <h1>{drink.ko}</h1>
          <i lang="en">{drink.en}</i>
          <p>{drink.note}</p>
          {detail ? (
            <span>
              {drink.glass} · {drink.abv}%
            </span>
          ) : (
            <Link className="opt-action" to={'/cocktails/' + drink.slug}>
              레시피 보기 ↗
            </Link>
          )}
          {children}
        </div>
        <div className="fl-picture" data-open={open}>
          <img className="fl-original" src={drink.photo} alt={drink.ko} />
          <div className="fl-shutter" aria-hidden="true">
            {Array.from({ length: 10 }, (_, n) => (
              <span key={n}>
                <img src={drink.photo} alt="" style={{ left: `calc(-${n} * 1cqw * 4 - 0.7cqw)` }} />
              </span>
            ))}
          </div>
          <Glass
            as="button"
            variant="control"
            className="fl-handle"
            aria-label="골유리 열기"
            aria-pressed={open}
            onClick={() => setOpen(!open)}
          >
            <MoveHorizontal aria-hidden="true" />
          </Glass>
        </div>
      </div>
      {detail && <Recipe drink={drink} />}
    </Screen>
  )
}
export function FluteHome() {
  const [selected, setSelected] = useState(0)
  return (
    <FluteView drink={collection[selected]!}>
      <div className="fl-index" role="group" aria-label="칵테일 선택">
        {collection.map((c, i) => (
          <button key={c.slug} aria-pressed={i === selected} onClick={() => setSelected(i)}>
            {c.ko}
          </button>
        ))}
      </div>
    </FluteView>
  )
}
export function FluteDetail() {
  const { slug } = useParams()
  return <FluteView key={slug} drink={findCocktail(slug)} detail />
}
