import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { NAV } from '../../site/nav'
export function ApertureShell({ children }: { children: ReactNode }) {
  return (
    <div className="ap-site">
      <header className="ap-header">
        <Link className="ap-brand" to="/">
          콕텔로<span> / OPEN FRAME</span>
        </Link>
        <nav aria-label="주 메뉴">
          {NAV.map((x) => (
            <NavLink key={x.to} to={x.to} end={x.to === '/'}>
              {x.label}
            </NavLink>
          ))}
        </nav>
        <Link className="ap-login" to="/login">
          로그인 ↗
        </Link>
      </header>
      <main className="ap-main">{children}</main>
      <footer className="ap-footer">
        <span>한 잔을 크게, 한 번에 하나씩.</span>
        <Link to="/design">디자인 바꾸기 ↗</Link>
      </footer>
    </div>
  )
}
