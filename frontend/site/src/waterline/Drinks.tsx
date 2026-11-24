import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowRight, Beaker, Bookmark, Camera, Search, Sparkles } from 'lucide-react'
import { Glass } from '@ds/glass/Glass'
import { COCKTAILS, BASES, findCocktail } from '../data/cocktails'
import { ME } from '../data/community'
import { Screen, TasteMeter } from '../common/kit'
import { ChoiceRail, DrinkLink, FilePhoto, Picture, Rail } from './kit'
import { FilterMenu } from './FilterMenu'
import { useLibrary } from './library'
import { IngredientName, IngredientText } from './IngredientGuide'
import { IngredientPicker } from './IngredientPicker'
import { matchPantry } from '../data/pantry'
const picks = ['daiquiri', 'aperol-spritz', 'espresso-martini'].map(findCocktail)
export function Home() {
  const [pick, setPick] = useState(0)
  const c = picks[pick]!
  return (
    <Screen name="home">
      <div className="wl-cover">
        <div className="wl-lead wl-enter" key={c.slug}>
          <small>
            {c.place} · {c.era}
          </small>
          <h1>{c.ko}</h1>
          <i>{c.en}</i>
          <p>
            <IngredientText>{c.note}</IngredientText>
          </p>
          <Glass as={Link} variant="action" className="wl-action" to={'/cocktails/' + c.slug}>
            레시피 보기 <ArrowRight size={17} />
          </Glass>
        </div>
        <Picture c={c}>
          <div className="wl-float">
            <ChoiceRail
              appearance="photo"
              label="오늘의 한 잔"
              items={picks.map((x) => x.ko)}
              selected={c.ko}
              onSelect={(name) => setPick(picks.findIndex((x) => x.ko === name))}
            />
          </div>
        </Picture>
      </div>
      <div className="wl-sectionhead">
        <h2>칵테일 도감</h2>
        <Link className="wl-link-action" to="/cocktails">
          전체 보기 ↗
        </Link>
      </div>
      <div className="wl-strip">
        {COCKTAILS.slice(0, 3).map((x) => (
          <DrinkLink key={x.slug} c={x} />
        ))}
      </div>
    </Screen>
  )
}
export function Catalog() {
  const [q, setQ] = useState(''),
    [base, setBase] = useState(''),
    [sort, setSort] = useState('인기')
  const all = COCKTAILS.filter(
    (c) =>
      (!base || base === c.base) && (c.ko + c.en).toLowerCase().includes(q.trim().toLowerCase()),
  ).sort((a, b) =>
    sort === '인기'
      ? b.reviews - a.reviews
      : sort === '이름'
        ? a.ko.localeCompare(b.ko)
        : b.abv - a.abv,
  )
  return (
    <Screen name="cocktails">
      <h1>칵테일 도감</h1>
      <div className="wl-catalog">
        <aside>
          <Picture c={all[0] ?? picks[0]!} />
        </aside>
        <section>
          <div className="wl-catalog-tools">
            <Rail label="도감 검색" className="wl-catalog-search">
              <Search size={18} aria-hidden />
              <input
                type="search"
                aria-label="칵테일 이름 검색"
                placeholder="이름으로 찾기"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </Rail>
            <div className="wl-catalog-filters" role="group" aria-label="도감 필터와 정렬">
              <FilterMenu
                label="기주"
                value={base || '전체'}
                options={['전체', ...BASES]}
                explainIngredients
                onChange={(next) => setBase(next === '전체' ? '' : next)}
              />
              <FilterMenu
                label="정렬"
                value={sort}
                options={['인기', '도수', '이름']}
                onChange={setSort}
              />
              <small role="status">{all.length}잔</small>
            </div>
          </div>
          <div key={base + sort} className="wl-enter">
            {all.map((c) => (
              <DrinkLink key={c.slug} c={c} />
            ))}
            {!all.length && <p>일치하는 잔이 없어요. 이름이나 기주를 바꿔 보세요.</p>}
          </div>
        </section>
      </div>
    </Screen>
  )
}
export function Detail() {
  const { slug } = useParams()
  return <Recipe key={slug} slug={slug} />
}
function Recipe({ slug }: { slug?: string }) {
  const c = findCocktail(slug)
  const [n, setN] = useState(1)
  const { saved, toggle } = useLibrary()
  return (
    <Screen name="detail">
      <div className="wl-detail">
        <aside>
          <Picture c={c}>
            <Glass
              as="button"
              variant="control"
              className="wl-bookmark"
              aria-label="즐겨찾기"
              aria-pressed={saved.includes(c.slug)}
              onClick={() => toggle(c.slug)}
            >
              <Bookmark fill={saved.includes(c.slug) ? 'currentColor' : 'none'} />
            </Glass>
          </Picture>
        </aside>
        <article>
          <small>
            <IngredientName name={c.base} /> · {c.abv}% · {c.glass}
          </small>
          <h1>{c.ko}</h1>
          <i>{c.en}</i>
          <p>
            <IngredientText>{c.note}</IngredientText>
          </p>
          <h2>재료</h2>
          <Rail label="계량" className="wl-measure">
            <button disabled={n === 1} aria-label="한 잔 줄이기" onClick={() => setN(n - 1)}>
              −
            </button>
            <div>
              <output aria-live="polite">
                <span className="wl-enter" key={n}>
                  {n}잔 · {n * c.ml} ml
                </span>
              </output>
              <span className="wl-volume" aria-hidden>
                {[1, 2, 3, 4].map((level) => (
                  <span key={level} data-filled={level <= n || undefined} />
                ))}
              </span>
            </div>
            <button disabled={n === 4} aria-label="한 잔 늘리기" onClick={() => setN(n + 1)}>
              ＋
            </button>
          </Rail>
          <dl>
            {c.ingredients.map((i) => (
              <div key={i.name}>
                <dt>
                  <IngredientName name={i.name} />
                </dt>
                <dd>
                  {i.ml !== undefined ? i.ml * n + ' ml' : (n > 1 ? '잔마다 ' : '') + i.amount}
                </dd>
              </div>
            ))}
          </dl>
          <h2>만드는 법</h2>
          <ol>
            {c.steps.map((s) => (
              <li key={s.text}>
                <IngredientText>{s.text}</IngredientText>
              </li>
            ))}
          </ol>
          <h2>맛</h2>
          <TasteMeter cocktail={c} />
        </article>
      </div>
    </Screen>
  )
}
export function Recommend() {
  const [mode, setMode] = useState('내 재료'),
    [pantry, setPantry] = useState<string[]>(() => [...ME.bar]),
    [mood, setMood] = useState('상쾌한'),
    [photo, setPhoto] = useState('')
  const best = mode === '내 재료' ? matchPantry(pantry)[0] : undefined
  const result =
    mode === '사진'
      ? photo
        ? picks[1]
        : undefined
      : mode === '내 재료'
        ? best?.cocktail
        : COCKTAILS.find((c) => c.moods.includes(mood))
  return (
    <Screen name="recommend">
      <h1>한 잔 찾기</h1>
      <div className="wl-match">
        <section>
          <ChoiceRail
            appearance="methods"
            label="추천 방법"
            items={['내 재료', '분위기', '사진']}
            icons={[Beaker, Sparkles, Camera]}
            selected={mode}
            onSelect={setMode}
          />
          <h2 className="wl-enter" key={`heading-${mode}`}>
            {mode === '내 재료'
              ? '가진 재료를 고르세요'
              : mode === '분위기'
                ? '어떤 맛이 끌리나요?'
                : '사진으로 찾아보기'}
          </h2>
          <div className="wl-enter" hidden={mode !== '사진'}>
            <FilePhoto onFile={setPhoto} />
            {photo && <img className="wl-thumb" src={photo} alt="선택한 사진" />}
            <p>시연용으로 준비된 한 잔을 보여줘요.</p>
          </div>
          {mode === '내 재료' && (
            <div className="wl-enter wl-picker-wrap">
              <IngredientPicker selected={pantry} onChange={setPantry} />
            </div>
          )}
          {mode === '분위기' && (
            <div className="wl-options wl-enter" key={`options-${mode}`}>
              {['상쾌한', '쌉쌀한', '가볍게'].map((v) => (
                <button key={v} type="button" aria-pressed={mood === v} onClick={() => setMood(v)}>
                  {v}
                </button>
              ))}
            </div>
          )}
        </section>
        <section aria-live="polite">
          <div key={mode + (result?.slug ?? '')} className="wl-result wl-enter">
            {result ? (
              <>
                <DrinkLink c={result} explainBase={mode !== '내 재료'} />
                {mode === '내 재료' && best && (
                  <p className="wl-pantry-fit">
                    재료 {best.have.length + best.missing.length}개 중 {best.have.length}개 있음
                    {best.missing.length > 0 && <> · 더 필요: {best.missing.join(', ')}</>}
                  </p>
                )}
                <Picture c={result} />
              </>
            ) : (
              <p>
                {mode === '사진'
                  ? '사진을 고르면 결과가 여기에 나타나요.'
                  : mode === '내 재료'
                    ? '재료를 하나 이상 고르면 만들 수 있는 잔을 보여줘요.'
                    : '이 분위기에 맞는 잔이 없어요.'}
              </p>
            )}
          </div>
        </section>
      </div>
    </Screen>
  )
}
