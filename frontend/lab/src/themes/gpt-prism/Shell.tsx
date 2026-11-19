import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { GlassNav } from '@ds/glass/GlassNav'
import { Moon, Sun } from 'lucide-react'
import { useDesign } from '../../site/design'
import { NAV, activeNav } from '../../site/nav'
export function PrismShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { state, change } = useDesign()
  const dark = state.scheme === 'dark'
  return (
    <div className="pr-site">
      <header className="pr-header">
        <Link className="pr-brand" to="/">
          콕텔로<span> / 한 잔의 이음새</span>
        </Link>
        <div className="pr-header-actions">
          <button
            className="pr-switch"
            role="switch"
            aria-label="다크 테마"
            aria-checked={dark}
            onClick={() => change({ scheme: dark ? 'light' : 'dark' })}
          >
            <Sun size={18} aria-hidden />
            <Moon size={18} aria-hidden />
            <span className="pr-switch-thumb" aria-hidden />
          </button>
          <Link className="pr-login" to="/login">
            로그인 ↗
          </Link>
        </div>
      </header>
      <GlassNav activeKey={activeNav(pathname)} className="pr-nav" aria-label="주 메뉴">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'}>
            <Icon size={18} aria-hidden />
            <span>{label}</span>
          </NavLink>
        ))}
      </GlassNav>
      <main className="pr-main">{children}</main>
    </div>
  )
}
