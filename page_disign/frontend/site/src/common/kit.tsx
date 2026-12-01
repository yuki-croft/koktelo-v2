import type { CSSProperties, ReactNode } from 'react'
import { TASTE_LABEL, type Cocktail, type TasteKey } from '../data/cocktails'

/**
 * 공용 부품 — 고정된 전역 클래스(k-*)를 쓰고, 수면 CSS(`waterline/*.css`)가 다시 그린다.
 * 클래스 이름을 바꾸면 수면 CSS가 깨진다.
 */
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

/** 화면 틀 */
export function Screen({ name, children }: { name: string; children: ReactNode }) {
  return <div className={`k-screen k-screen--${name}`}>{children}</div>
}
