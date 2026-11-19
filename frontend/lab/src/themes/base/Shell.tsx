import { Link, NavLink, useLocation } from 'react-router'
import { GlassNav } from '@ds/glass/GlassNav'
import type { ReactNode } from 'react'
import { activeNav, NAV } from '../../site/nav'

/** 기준선 — 지금까지 합의된 방향(D-001 · D-004 · D-007 · D-009 잠정)을 사이트 전체에 그대로 둔 대조군 */
export function BaseShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <div className="b-site">
      <header className="b-top">
        <Link className="b-mark" to="/">
          콕텔로
        </Link>
        <nav className="b-nav" aria-label="주 메뉴">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="b-link">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link className="b-login" to="/login">
          로그인
        </Link>
      </header>
      <main className="b-main">{children}</main>
      <GlassNav activeKey={activeNav(pathname)} className="b-dock" aria-label="주 메뉴">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="b-dock-item">
            <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
            <span>{label}</span>
          </NavLink>
        ))}
      </GlassNav>
    </div>
  )
}
