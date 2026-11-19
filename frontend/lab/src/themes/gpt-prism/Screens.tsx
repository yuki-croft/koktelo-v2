import { useEffect, useId, useState, type ChangeEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { COCKTAILS, findCocktail, type Cocktail } from '../../data/cocktails'
import { Screen, TasteMeter } from '../../site/kit'
import { useCalm } from '../../site/motion'
import { LensChoices } from '../gpt-aperture/Choices'
const TASTES = [
  { name: '상큼하게', slug: 'margarita' },
  { name: '쌉쌀하게', slug: 'negroni' },
  { name: '천천히', slug: 'old-fashioned' },
] as const
function PhotoPlane({ c, animated = false }: { c: Cocktail; animated?: boolean }) {
  const calm = useCalm()
  return (
    <div className="pr-photo-plane" data-calm={calm} data-animate={animated}>
      <img key={c.slug} src={c.photo} alt={c.ko} />
      <span className="pr-photo-type" aria-hidden>
        {c.en}
      </span>
    </div>
  )
}
export function PrismHome() {
  const [taste, setTaste] = useState(1)
  const [animated, setAnimated] = useState(false)
  const c = findCocktail(TASTES[taste]!.slug)
  const id = useId()
  return (
    <Screen name="home">
      <header className="pr-intro">
        <p>오늘의 방향을 고르면, 한 잔이 이어집니다.</p>
        <h1>
          마음이 먼저.
          <br />
          잔은 그다음.
        </h1>
      </header>
      <section className="pr-scene">
        <PhotoPlane c={c} animated={animated} />
        <div className="pr-join">
          <LensChoices
            items={TASTES.map((x) => x.name)}
            value={taste}
            onChange={(next) => {
              setAnimated(true)
              setTaste(next)
            }}
            label="지금의 취향"
            panelId={id}
            className="pr-choices"
          />
        </div>
        <div className="pr-result" id={id} role="tabpanel" aria-label="고른 취향의 한 잔">
          <div>
            <p>
              오늘의 한 잔 / {c.era} {c.place}
            </p>
            <h2>{c.ko}</h2>
            <p>
              {c.base} · {c.abv}% · {c.ml} ml
            </p>
          </div>
          <div>
            <p>{c.note}</p>
            <Link className="pr-primary" to={'/cocktails/' + c.slug}>
              이 잔 만들기 ↗
            </Link>
            <Link className="pr-link" to="/recommend">
              내 사진·재료로 찾아보기 →
            </Link>
          </div>
        </div>
      </section>
      <section className="pr-quiet">
        <h2>
          많이 고르지 않아도,
          <br />
          취향은 선명해집니다.
        </h2>
        <Link className="pr-link" to="/cocktails">
          다른 잔은 도감에서 →
        </Link>
      </section>
    </Screen>
  )
}
export function PrismDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  return <PrismRecipe key={c.slug} c={c} />
}
function PrismRecipe({ c }: { c: Cocktail }) {
  const [count, setCount] = useState(1)
  const [step, setStep] = useState(0)
  return (
    <Screen name="detail">
      <Link className="pr-link" to="/cocktails">
        ← 도감
      </Link>
      <header className="pr-detail-head">
        <h1>{c.ko}</h1>
        <p>
          {c.en} / {c.abv}% / {c.glass}
        </p>
      </header>
      <section className="pr-scene">
        <PhotoPlane c={c} />
        <Glass variant="dock" className="pr-counter" role="group" aria-label="잔 수">
          <button
            aria-label="한 잔 줄이기"
            disabled={count === 1}
            onClick={() => setCount((n) => n - 1)}
          >
            −
          </button>
          <output aria-live="polite">{count}잔</output>
          <button
            aria-label="한 잔 늘리기"
            disabled={count === 4}
            onClick={() => setCount((n) => n + 1)}
          >
            +
          </button>
        </Glass>
        <div className="pr-recipe-paper">
          <aside>
            <p>이음매에서 잔 수를 조절하세요.</p>
            <h2>한 잔의 비율</h2>
            <p aria-live="polite">총 {c.ml * count} ml</p>
            <dl className="pr-ingredients">
              {c.ingredients.map((x) => (
                <div key={x.name}>
                  <dt>{x.name}</dt>
                  <dd>{x.ml !== undefined ? x.ml * count + ' ml' : x.amount}</dd>
                </div>
              ))}
            </dl>
            <TasteMeter cocktail={c} />
          </aside>
          <section aria-label="만드는 법">
            <p>수동으로 읽는 제조 순서</p>
            <h2>지금은 {step + 1}번째.</h2>
            <ol className="pr-steps">
              {c.steps.map((s, i) => (
                <li key={s.text}>
                  <button
                    aria-current={step === i ? 'step' : undefined}
                    aria-pressed={step === i}
                    onClick={() => setStep(i)}
                  >
                    <span>0{i + 1}</span>
                    {s.text}
                  </button>
                </li>
              ))}
            </ol>
            <button className="pr-primary" onClick={() => setStep((i) => (i + 1) % c.steps.length)}>
              {step === c.steps.length - 1 ? '처음부터' : '다음 단계'} →
            </button>
            <p className="pr-footnote">{c.note}</p>
          </section>
        </div>
      </section>
    </Screen>
  )
}
const PANTRY = ['진', '캄파리', '스위트 베르무트', '화이트 럼', '라임즙', '설탕 시럽'] as const
export function PrismRecommend() {
  const [mode, setMode] = useState(0)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [have, setHave] = useState<string[]>(['진', '캄파리', '스위트 베르무트'])
  const id = useId()
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  function choose(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('사진 파일을 골라 주세요.')
      return
    }
    setError('')
    setPreview(URL.createObjectURL(f))
  }
  const results =
    mode === 0
      ? ['negroni', 'margarita', 'old-fashioned'].map(findCocktail)
      : COCKTAILS.filter((c) =>
          c.ingredients.filter((i) => i.ml !== undefined).every((i) => have.includes(i.name)),
        )
  return (
    <Screen name="recommend">
      <header className="pr-intro">
        <p>취향을 건네는 두 가지 방법</p>
        <h1>
          한 장의 기분.
          <br />
          지금 가진 재료.
        </h1>
      </header>
      <LensChoices
        items={['사진으로', '재료로']}
        value={mode}
        onChange={setMode}
        label="추천 입력 방법"
        panelId={id}
        className="pr-choices pr-methods"
      />
      <div
        className="pr-recommend"
        id={id}
        role="tabpanel"
        aria-label={mode === 0 ? '사진으로 찾기' : '재료로 찾기'}
      >
        <section className="pr-input-plane">
          {mode === 0 ? (
            <>
              <div className="pr-preview">
                {preview ? (
                  <img src={preview} alt="고른 사진 미리보기" />
                ) : (
                  <img src={findCocktail('mojito').photo} alt="분위기 사진 예시 — 모히토" />
                )}
                <label className="pr-file-label">
                  <span>{preview ? '다른 사진 불러오기 ↗' : '사진 불러오기 ↗'}</span>
                  <input type="file" accept="image/*" onChange={choose} />
                </label>
              </div>
              <p>
                사진은 이 브라우저에서만 미리 봅니다. 아래는 준비된 시연 결과이며 사진 분석 결과가
                아닙니다.
              </p>
              {error && <p role="alert">{error}</p>}
            </>
          ) : (
            <>
              <h2>내 바에 있는 것</h2>
              <div className="pr-pantry">
                {PANTRY.map((name) => (
                  <button
                    key={name}
                    aria-pressed={have.includes(name)}
                    onClick={() =>
                      setHave((list) =>
                        list.includes(name) ? list.filter((n) => n !== name) : [...list, name],
                      )
                    }
                  >
                    {name}
                    <span aria-hidden>{have.includes(name) ? '✓' : '+'}</span>
                  </button>
                ))}
              </div>
              <p>계량 재료가 모두 있는 레시피만 보여 줍니다. 장식과 얼음은 따로 준비하세요.</p>
            </>
          )}
        </section>
        <section className="pr-matches" aria-label="추천 시연 결과">
          <p role="status">
            {mode === 0 ? '사진 분위기 예시 세트' : `계량 재료가 맞는 ${results.length}잔`}
          </p>
          {results.map((c, i) => (
            <Link key={c.slug} to={'/cocktails/' + c.slug}>
              <img src={c.photo} alt="" />
              <div>
                <small>
                  0{i + 1} / {c.base}
                </small>
                <h2>{c.ko}</h2>
                <p>
                  {c.abv}% · {c.ml} ml
                </p>
              </div>
              <span aria-hidden>↗</span>
            </Link>
          ))}
          {!results.length && (
            <p className="pr-empty">아직 맞는 잔이 없습니다. 가진 재료를 더 골라 보세요.</p>
          )}
        </section>
      </div>
    </Screen>
  )
}
