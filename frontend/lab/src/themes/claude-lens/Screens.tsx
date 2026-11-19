import { ArrowLeft, Heart, Play } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { COCKTAILS, findCocktail, totalSeconds } from '../../data/cocktails'
import { POSTS } from '../../data/community'
import { PostRow, RatioBar, Screen, SectionHead, TasteMeter } from '../../site/kit'
import { LensStage, LoupeGrid } from './parts'

export function LensHome() {
  const today = findCocktail('negroni')
  return (
    <Screen name="home">
      <LensStage className="l-hero" src={today.photo} alt={`${today.ko} 한 잔`} invert>
        <div className="l-hero-text">
          <span className="l-eyebrow">오늘의 한 잔 · 구슬을 움직여 들여다보세요</span>
          <h1 className="l-hero-name">{today.ko}</h1>
          <span className="l-hero-en">
            {today.en}, {today.era} · {today.place}
          </span>
          <Link className="l-hero-link" to={`/cocktails/${today.slug}`}>
            가까이 보기
          </Link>
        </div>
      </LensStage>

      <section className="k-section l-section">
        <SectionHead title="렌즈로 둘러보기" sub="사진 위에 손끝을 올리면 확대됩니다" more={{ to: '/cocktails', label: '도감 전체' }} />
        <LoupeGrid items={COCKTAILS} />
      </section>

      <section className="k-section l-section">
        <SectionHead title="커뮤니티" more={{ to: '/community', label: '더 보기' }} />
        <div className="k-posts">
          {POSTS.slice(0, 3).map((p) => (
            <PostRow key={p.id} post={p} />
          ))}
        </div>
      </section>
    </Screen>
  )
}

export function LensDetail() {
  const { slug } = useParams()
  const c = findCocktail(slug)
  const [saved, setSaved] = useState(false)
  return (
    <Screen name="detail">
      <LensStage className="l-detail-stage" src={c.photo} alt={`${c.ko} 한 잔`} scale={2.2}>
        <Link className="l-back" to="/cocktails" aria-label="도감으로">
          <ArrowLeft aria-hidden="true" size={22} />
        </Link>
      </LensStage>
      <Glass as="section" variant="sheet" className="l-sheet" aria-label={`${c.ko} 정보`}>
        <span className="l-grabber" aria-hidden="true" />
        <span className="k-eyebrow">
          {c.base} · {c.glass}
        </span>
        <h1 className="k-detail-name">{c.ko}</h1>
        <span className="k-detail-en">
          {c.en}, {c.era} · {c.place}
        </span>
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
            <dd>{c.rating}</dd>
          </div>
        </dl>
        <div className="k-actions">
          <a className="k-btn" data-tone="primary" href="#l-steps">
            <Play aria-hidden="true" size={18} /> 따라 만들기 · {totalSeconds(c)}초
          </a>
          <button type="button" className="k-btn" data-tone="quiet" aria-pressed={saved} onClick={() => setSaved((v) => !v)}>
            <Heart aria-hidden="true" size={18} /> {saved ? '저장됨' : '즐겨찾기'}
          </button>
        </div>
        <p className="k-detail-note">{c.note}</p>

        <section className="k-section">
          <SectionHead title="재료" sub={`${c.ml} ml 한 잔`} />
          <RatioBar cocktail={c} labels />
          <ul className="k-ingredients">
            {c.ingredients.map((i) => (
              <li key={i.name}>
                <span>{i.name}</span>
                <span className="k-ing-amount">{i.amount}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="k-section" id="l-steps">
          <SectionHead title="만드는 법" />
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
        <section className="k-section">
          <SectionHead title="맛" />
          <TasteMeter cocktail={c} />
        </section>
      </Glass>
    </Screen>
  )
}
