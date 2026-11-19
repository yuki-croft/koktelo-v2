import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { NAV } from '../../site/nav'
export function GptExposureShell({ children }: { children: ReactNode }) {
  return (
    <div className="ex-site">
      <header className="ex-header">
        <Link to="/">
          콕텔로<span> / A STUDY IN TASTE</span>
        </Link>
        <Link to="/login">로그인 ↗</Link>
      </header>
      <nav className="ex-nav" aria-label="주 메뉴">
        {NAV.map((item, i) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}>
            <small>0{i + 1}</small>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className="ex-main">{children}</main>
      <footer className="ex-footer">한 잔의 이름을 읽는 다른 방식. · 감광판 / 실험 디자인</footer>
    </div>
  )
}
