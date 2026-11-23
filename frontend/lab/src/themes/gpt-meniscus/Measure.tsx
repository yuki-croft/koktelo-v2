import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Minus, Plus } from 'lucide-react'
import { Glass } from '@ds/glass/Glass'
import { findCocktail, type Cocktail } from '../../data/cocktails'
import { Screen } from '../../site/kit'
import { Recipe } from '../gpt-flute/Frame'
import './theme.css'

function MeasuringBar({ drink, detail = false }: { drink: Cocktail; detail?: boolean }) {
  const [count, setCount] = useState(1)
  return (
    <Screen name={detail ? 'detail' : 'home'}>
      <div className="mn-spread">
        <div className="mn-image">
          <img src={drink.photo} alt={drink.ko} />
          <div className="mn-tube" aria-hidden="true">
            <div className="mn-column" style={{ height: `${count * 21}%` }} />
            {[4, 3, 2, 1].map((n) => (
              <span key={n} className="mn-mark" style={{ bottom: `${n * 21}%` }}>
                {n}
              </span>
            ))}
          </div>
        </div>
        <section className="mn-copy">
          <p className="opt-place">
            {drink.place} · {drink.era}
          </p>
          <h1>{drink.ko}</h1>
          <i lang="en">{drink.en}</i>
          <div className="mn-measure">
            <output aria-live="polite" aria-atomic="true">
              <strong>{drink.ml * count}</strong> ml <span> / {count}잔</span>
            </output>
            <div className="mn-controls" role="group" aria-label="잔 수">
              <Glass
                as="button"
                variant="control"
                aria-label="한 잔 줄이기"
                disabled={count === 1}
                onClick={() => setCount(count - 1)}
              >
                <Minus aria-hidden="true" />
              </Glass>
              <Glass
                as="button"
                variant="control"
                aria-label="한 잔 늘리기"
                disabled={count === 4}
                onClick={() => setCount(count + 1)}
              >
                <Plus aria-hidden="true" />
              </Glass>
            </div>
          </div>
          <p>{drink.note}</p>
          {!detail && (
            <a
              className="opt-action"
              href="#mn-recipe"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('mn-recipe')?.focus()
              }}
            >
              재료와 만드는 법 ↓
            </a>
          )}
        </section>
      </div>
      <div id="mn-recipe" tabIndex={-1}>
        <Recipe drink={drink} count={count} />
      </div>
      <Link className="opt-action" to="/cocktails">
        다른 칵테일 보기 ↗
      </Link>
    </Screen>
  )
}
export function MeasureHome() {
  return <MeasuringBar drink={findCocktail('mojito')} />
}
export function MeasureDetail() {
  const { slug } = useParams()
  return <MeasuringBar key={slug} detail drink={findCocktail(slug)} />
}
