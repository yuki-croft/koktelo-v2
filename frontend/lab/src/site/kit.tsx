import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { shares, TASTE_LABEL, type Cocktail, type TasteKey } from '../data/cocktails'
import type { Post } from '../data/community'

/**
 * 기본 화면의 부품 — 모든 후보가 CSS로 다시 그릴 수 있도록 **고정된 전역 클래스(k-*)** 를 쓴다.
 * 클래스 이름을 바꾸면 모든 후보 CSS가 깨진다: 추가만 하고 바꾸지 않는다.
 */
export function Photo({
  src,
  alt,
  ratio,
  className = '',
  eager = false,
}: {
  src: string
  alt: string
  /** 없으면 후보 · 디자인 조정의 --k-photo-ratio (기본 4:5) */
  ratio?: string
  className?: string
  eager?: boolean
}) {
  return (
    <span className={`k-photo ${className}`} style={ratio ? ({ '--ratio': ratio } as CSSProperties) : undefined}>
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
    </span>
  )
}

/** 재료 비율 — 계량된 재료만, 길이 = 비율. 색 면이 아니라 선 · 눈금으로 그리는 것은 후보 CSS 몫 */
export function RatioBar({ cocktail, labels = false }: { cocktail: Cocktail; labels?: boolean }) {
  return (
    <span className="k-ratio" aria-hidden={!labels}>
      {shares(cocktail).map((s) => (
        <span key={s.name} className="k-ratio-part" style={{ '--share': s.share } as CSSProperties}>
          {labels && <span className="k-ratio-label">{s.name}</span>}
        </span>
      ))}
    </span>
  )
}

export function CocktailCard({ cocktail, index }: { cocktail: Cocktail; index: number }) {
  return (
    <article className="k-card" data-slug={cocktail.slug}>
      <Link className="k-card-link" to={`/cocktails/${cocktail.slug}`}>
        <Photo className="k-card-photo" src={cocktail.photo} alt="" />
        <span className="k-card-no">{String(index + 1).padStart(2, '0')}</span>
        <span className="k-card-name">{cocktail.ko}</span>
        <span className="k-card-en">{cocktail.en}</span>
        <span className="k-card-meta">
          <span className="k-card-base">{cocktail.base}</span>
          <span className="k-card-abv">{cocktail.abv}%</span>
          <span className="k-card-era">
            {cocktail.era} · {cocktail.place}
          </span>
        </span>
        <RatioBar cocktail={cocktail} />
      </Link>
    </article>
  )
}

export function CardGrid({ items, className = '' }: { items: Cocktail[]; className?: string }) {
  return (
    <div className={`k-grid ${className}`}>
      {items.map((c, i) => (
        <CocktailCard key={c.slug} cocktail={c} index={i} />
      ))}
    </div>
  )
}

export function SectionHead({
  title,
  sub,
  more,
  no,
}: {
  title: string
  sub?: string
  more?: { to: string; label: string }
  no?: string
}) {
  return (
    <header className="k-section-head">
      {no && <span className="k-section-no">{no}</span>}
      <h2 className="k-section-title">{title}</h2>
      {sub && <p className="k-section-sub">{sub}</p>}
      {more && (
        <Link className="k-more" to={more.to}>
          {more.label}
        </Link>
      )}
    </header>
  )
}

export function TasteMeter({ cocktail }: { cocktail: Cocktail }) {
  const keys = Object.keys(TASTE_LABEL) as TasteKey[]
  return (
    <dl className="k-taste">
      {keys.map((key) => (
        <div key={key} className="k-taste-row" style={{ '--v': cocktail.taste[key] } as CSSProperties}>
          <dt>{TASTE_LABEL[key]}</dt>
          <dd>
            <span className="k-taste-track" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className="k-taste-tick" data-on={n <= cocktail.taste[key] || undefined} />
              ))}
            </span>
            <span className="k-sr">5 중 {cocktail.taste[key]}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function PostRow({ post }: { post: Post }) {
  return (
    <article className="k-post" data-board={post.board}>
      <Link className="k-post-link" to={`/community/posts/${post.id}`}>
        <span className="k-post-board">{post.board}</span>
        <span className="k-post-title">{post.title}</span>
        <span className="k-post-excerpt">{post.excerpt}</span>
        <span className="k-post-meta">
          <span className="k-post-author" data-role={post.role}>
            {post.author}
            {post.role === '전문가' && <span className="k-badge">전문가</span>}
          </span>
          <span>좋아요 {post.likes}</span>
          <span>댓글 {post.comments}</span>
          <span>{post.ago}</span>
        </span>
      </Link>
    </article>
  )
}

/**
 * 시험 사이트의 양식 — 보내기를 눌러도 아무 데도 가지 않는다는 것을 화면에서 알려 준다
 * (아무 반응이 없으면 고장으로 보인다). 알림 줄은 비어 있으면 숨는다.
 */
export function DemoForm({ className, children }: { className: string; children: ReactNode }) {
  const [sent, setSent] = useState(false)
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault()
        setSent(true)
      }}
    >
      {children}
      <p className="k-demo-note" role="status">
        {sent ? '시험 사이트라 실제로 보내지지 않습니다 — 화면만 봅니다.' : ''}
      </p>
    </form>
  )
}

/** 화면 틀 — layout은 이 페이지의 구조(site/layout.ts). CSS는 [data-layout]으로 배치를 바꾼다 */
export function Screen({ name, layout, children }: { name: string; layout?: string; children: ReactNode }) {
  return (
    <div className={`k-screen k-screen--${name}`} data-layout={layout}>
      {children}
    </div>
  )
}
