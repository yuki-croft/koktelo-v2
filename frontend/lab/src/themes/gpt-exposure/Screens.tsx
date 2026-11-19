import { useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { Glass } from '@ds/glass/Glass'
import { COCKTAILS, findCocktail, type Cocktail } from '../../data/cocktails'
import { Screen, TasteMeter } from '../../site/kit'
function Plate({ c }: { c: Cocktail }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="ex-plate" data-open={open}>
      <div
        className="ex-letter"
        aria-hidden
        style={{ '--image': `url("${c.photo}")` } as CSSProperties}
      >
        {c.en}
      </div>
      <img src={c.photo} alt={c.ko} />
      <button onClick={() => setOpen(!open)} aria-pressed={open}>
        {open ? '이름의 면으로 ↗' : '사진 전체 보기 ↗'}
      </button>
    </div>
  )
}
export function ExposureHome() {
  const c = findCocktail('negroni')
  return (
    <Screen name="home">
      <p className="ex-kicker">
        01 / 오늘의 한 잔 · {c.era} {c.place}
      </p>
      <section className="ex-feature">
        <div>
          <h1>
            이름을
            <br />
            마시다.
          </h1>
          <p>
            {c.ko} · {c.base} · {c.abv}%
          </p>
          <Link className="ex-action" to={'/cocktails/' + c.slug}>
            레시피 읽기 ↗
          </Link>
        </div>
        <div className="ex-photo">
          <Plate c={c} />
          <Glass
            as={Link}
            to="/cocktails"
            variant="control"
            className="ex-glass"
            aria-label="전체 도감 보기"
          >
            <ArrowUpRight aria-hidden size={22} />
          </Glass>
        </div>
      </section>
      <h2 className="ex-section">
        다음 이름들 <span>/ 골라 읽기</span>
      </h2>
      <div className="ex-index">
        {COCKTAILS.slice(1, 7).map((x, i) => (
          <Link key={x.slug} to={'/cocktails/' + x.slug}>
            <img src={x.photo} alt="" />
            <span>
              0{i + 2} / {x.ko}
            </span>
            <small>
              {x.en} · {x.abv}%
            </small>
          </Link>
        ))}
      </div>
    </Screen>
  )
}
export function ExposureDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  return (
    <Screen name="detail">
      <Link className="ex-action" to="/cocktails">
        ← 도감
      </Link>
      <h1 className="ex-detail-title">
        {c.ko}
        <small>
          {c.en} / {c.era} {c.place}
        </small>
      </h1>
      <div className="ex-detail-grid">
        <Plate c={c} />
        <section>
          <h2>한 잔의 구성</h2>
          <p>
            {c.ml} ml · {c.abv}% · {c.glass}
          </p>
          <dl className="ex-ingredients">
            {c.ingredients.map((x) => (
              <div key={x.name}>
                <dt>{x.name}</dt>
                <dd>{x.amount}</dd>
              </div>
            ))}
          </dl>
          <p>{c.note}</p>
          <h2>만드는 순서</h2>
          <ol>
            {c.steps.map((s) => (
              <li key={s.text}>{s.text}</li>
            ))}
          </ol>
          <TasteMeter cocktail={c} />
        </section>
      </div>
    </Screen>
  )
}
