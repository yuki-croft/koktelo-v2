import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { Glass } from '@ds/glass/Glass'
import { COCKTAILS, findCocktail } from '../../data/cocktails'
import { Screen, TasteMeter } from '../../site/kit'
export function FoldHome() {
  const [active, setActive] = useState(0)
  return (
    <Screen name="home">
      <p>한 번에 하나를 펼쳐 보세요.</p>
      <h1 className="fo-title">
        취향은
        <br />
        접혀 있다.
      </h1>
      <div className="fo-works">
        {COCKTAILS.slice(0, 6).map((c, i) => (
          <section key={c.slug} className="fo-work">
            <button aria-expanded={active === i} onClick={() => setActive(i)}>
              <span>0{i + 1}</span>
              <strong>{c.ko}</strong>
              <small>
                {c.base} · {c.abv}%
              </small>
              <span aria-hidden>{active === i ? '−' : '+'}</span>
            </button>
            {active === i && (
              <div className="fo-window">
                <img src={c.photo} alt={c.ko} />
                <p>{c.note}</p>
                <Glass
                  as={Link}
                  to={'/cocktails/' + c.slug}
                  variant="control"
                  className="fo-glass"
                  aria-label={c.ko + ' 상세 보기'}
                >
                  <ArrowUpRight size={22} aria-hidden />
                </Glass>
              </div>
            )}
          </section>
        ))}
      </div>
      <Link className="fo-more" to="/cocktails">
        전체 도감으로 →
      </Link>
    </Screen>
  )
}
export function FoldDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const [step, setStep] = useState(0)
  return (
    <Screen name="detail">
      <Link className="fo-more" to="/cocktails">
        ← 도감
      </Link>
      <h1 className="fo-title">{c.ko}</h1>
      <p>
        {c.en} · {c.era} {c.place} · {c.ml} ml · {c.abv}%
      </p>
      <div className="fo-recipe">
        <aside>
          <h2>준비할 것</h2>
          <dl>
            {c.ingredients.map((x) => (
              <div key={x.name}>
                <dt>{x.name}</dt>
                <dd>{x.amount}</dd>
              </div>
            ))}
          </dl>
          <p>{c.note}</p>
          <TasteMeter cocktail={c} />
        </aside>
        <section aria-label="만드는 법">
          {c.steps.map((s, i) => (
            <div key={s.text} className="fo-step">
              <button onClick={() => setStep(i)} aria-pressed={step === i}>
                <span>0{i + 1}</span>
                {s.text}
              </button>
              {step === i && (
                <div className="fo-step-photo">
                  <img src={c.photo} alt="" />
                  <span>
                    현재 단계 {i + 1} / {c.steps.length}
                  </span>
                </div>
              )}
            </div>
          ))}
          <button className="fo-more" onClick={() => setStep((step + 1) % c.steps.length)}>
            {step === c.steps.length - 1 ? '첫 단계로' : '다음 단계로'} →
          </button>
        </section>
      </div>
    </Screen>
  )
}
