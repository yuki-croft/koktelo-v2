import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { GlassNav } from '@ds/glass/GlassNav'
import { activeNav, NAV } from '../../site/nav'

/**
 * 유리 구슬 — 사이트 = 사진을 들여다보는 곳. 앱 바가 없고 사진이 화면 끝까지 간다.
 * 이름표와 내비만 유리로 떠 있다: 위 왼쪽 서리 캡슐(이름 · 찾기), 아래 가운데 유리 독(모든 폭에서).
 */
export function LensShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <div className="l-site">
      <Glass variant="bar" className="l-top">
        <Link className="l-mark" to="/">
          콕텔로
        </Link>
        <Link className="l-search" to="/cocktails" aria-label="도감에서 찾기">
          <Search aria-hidden="true" size={20} />
        </Link>
      </Glass>
      <main className="l-main">{children}</main>
      <GlassNav activeKey={activeNav(pathname)} className="l-dock" aria-label="주 메뉴">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="l-dock-item">
            <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
            <span>{label}</span>
          </NavLink>
        ))}
      </GlassNav>
    </div>
  )
}
