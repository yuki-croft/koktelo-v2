import { useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { GlassNav } from '@ds/glass/GlassNav'
import { findCocktail } from '../../data/cocktails'
import { activeNav, NAV } from '../../site/nav'
import { BackdropContext, MELT_FILTER } from './backdrop'

/**
 * 유리 위젯 — liquidglassdesign.com/ui의 화면들을 사이트 골격으로.
 * 홈 · 상세는 화면 전체가 사진이고(Audio Player Card · Mindfulness처럼 사진 위 유리), 다른 페이지는 종이 바탕.
 * 내비는 iOS 26식 유리 알약 — 넓은 화면은 위 가운데, 좁은 화면은 아래 가운데. 선택 렌즈가 항목 사이를 굴절하며 옮겨 간다.
 */
export function WidgetShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const onPhoto = pathname === '/' || /^\/cocktails\/[^/]+$/.test(pathname)
  const [layers, setLayers] = useState<string[]>(['negroni'])
  const slug = layers[layers.length - 1] ?? 'negroni'
  const backdrop = useMemo(
    () => ({
      slug,
      // 새 사진을 위에 얹어 서서히 드러내고, 바로 아래 한 장만 남긴다
      setSlug: (next: string) => setLayers((list) => (list[list.length - 1] === next ? list : [...list.slice(-1), next])),
    }),
    [slug],
  )

  return (
    <BackdropContext.Provider value={backdrop}>
      <div className="w-site" data-on-photo={onPhoto || undefined}>
        <svg className="w-defs" aria-hidden="true" focusable="false">
          <filter id={MELT_FILTER} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.04" numOctaves={2} seed={7} />
            <feDisplacementMap in="SourceGraphic" scale={46} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        {onPhoto && (
          <div className="w-backdrop" aria-hidden="true">
            {layers.map((s) => (
              <img key={s} src={findCocktail(s).photo} alt="" className="w-backdrop-img" />
            ))}
          </div>
        )}
        <Link className="w-mark" to="/">
          콕텔로
        </Link>
        <GlassNav activeKey={activeNav(pathname)} className="w-nav" aria-label="주 메뉴">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className="w-nav-item">
              <Icon aria-hidden="true" size={20} strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </GlassNav>
        <main className="w-main">{children}</main>
      </div>
    </BackdropContext.Provider>
  )
}
