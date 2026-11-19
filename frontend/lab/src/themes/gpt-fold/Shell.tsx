import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { NAV } from '../../site/nav'
export function GptFoldShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <div className="fo-site">
      <aside className="fo-rail">
        <Link className="fo-mark" to="/">
          콕텔로
          <br />
          <small>접힌면 / INDEX</small>
        </Link>
        <details key={pathname} className="fo-menu">
          <summary>페이지 목차 열기</summary>
          <nav aria-label="주 메뉴">
            {NAV.map((x, i) => (
              <NavLink key={x.to} to={x.to} end={x.to === '/'}>
                <span>0{i + 1}</span>
                {x.label}
              </NavLink>
            ))}
            <Link to="/login">로그인 ↗</Link>
          </nav>
        </details>
        <nav className="fo-desktop-nav" aria-label="주 메뉴">
          {NAV.map((x, i) => (
            <NavLink key={x.to} to={x.to} end={x.to === '/'}>
              <span>0{i + 1}</span>
              {x.label}
            </NavLink>
          ))}
          <Link to="/login">로그인 ↗</Link>
        </nav>
      </aside>
      <main className="fo-main">{children}</main>
    </div>
  )
}
