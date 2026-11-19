import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Cocktail } from '../../data/cocktails'
import { Photo } from '../../site/kit'

/** 진열장 유리 — 사진 = 작품. 유리는 가장자리 선과 비스듬한 반사 한 줄로만 (가운데는 맑게) */
export function Vitrine({ c, eager = false }: { c: Cocktail; eager?: boolean }) {
  return (
    <figure className="g-vitrine">
      <Photo src={c.photo} alt={`${c.ko} 한 잔`} eager={eager} />
      <span className="g-vitrine-glass" aria-hidden="true" />
    </figure>
  )
}

/** 벽 캡션 — 이름 / 원어 · 연도 · 도시 / 재료를 "매체"처럼 / 용량 · 도수를 "크기"처럼 / 한 줄 */
export function WallLabel({ c, more = false, as: Tag = 'p' }: { c: Cocktail; more?: boolean; as?: 'p' | 'h1' }) {
  return (
    <div className="g-label">
      <Tag className="g-label-name">{c.ko}</Tag>
      <p className="g-label-en">
        {c.en}, {c.era} · {c.place}
      </p>
      <p className="g-label-medium">{c.ingredients.map((i) => i.name).join(', ')}</p>
      <p className="g-label-size">
        {c.ml} ml · {c.abv}%
      </p>
      <p className="g-label-note">{c.note}</p>
      {more && (
        <Link className="g-label-more" to={`/cocktails/${c.slug}`}>
          작품 보기 <ArrowRight aria-hidden="true" size={16} />
        </Link>
      )}
    </div>
  )
}

export function Works({ items, start = 1 }: { items: Cocktail[]; start?: number }) {
  return (
    <ol className="g-works">
      {items.map((c, i) => (
        <li key={c.slug} className="g-work" data-pos={i % 4}>
          <Link to={`/cocktails/${c.slug}`} className="g-work-link">
            <Photo src={c.photo} alt="" />
            <span className="g-work-no">No. {String(start + i).padStart(2, '0')}</span>
            <span className="g-work-name">{c.ko}</span>
            <span className="g-work-meta">
              {c.en}, {c.era}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}

export function RoomHead({ no, title, more }: { no: string; title: string; more?: { to: string; label: string } }) {
  return (
    <header className="g-room-head">
      <span className="g-room-no">{no}</span>
      <h2 className="g-room-title">{title}</h2>
      {more && (
        <Link className="g-room-more" to={more.to}>
          {more.label}
        </Link>
      )}
    </header>
  )
}
