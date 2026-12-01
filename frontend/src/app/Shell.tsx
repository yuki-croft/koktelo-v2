import { useEffect, useRef } from 'react'
import { Bell, BookOpen, FlaskRound, MessageCircle, MessagesSquare, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Glass } from '../design/glass/Glass'
import { WaterlineNav } from '../design/waterline/WaterlineNav'
import { useSession } from '../shared/api/queries'
import { RouteOutlet } from './RouteOutlet'

const menu = [
  {
    link: '/',
    label: '커뮤니티',
    icon: MessagesSquare,
    matches: (path: string) => path === '/' || path.startsWith('/community'),
  },
  {
    link: '/cocktails',
    label: '도감',
    icon: BookOpen,
    matches: (path: string) => path.startsWith('/cocktails'),
  },
  {
    link: '/ingredients',
    label: '재료',
    icon: FlaskRound,
    matches: (path: string) => path.startsWith('/ingredients'),
  },
  {
    link: '/me',
    label: '마이',
    icon: UserRound,
    matches: (path: string) => /^\/(me|settings|notifications)(\/|$)/.test(path),
  },
]

export function Brand({ waterline = false }: { waterline?: boolean }) {
  const mark = (
    <>
      <svg
        viewBox="0 0 32 32"
        width="32"
        height="32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3.8 9.5c2.5 6.1 6.3 9.1 12.2 9.1s9.7-3 12.2-9.1c-3.5 1.4-6.7 1.6-11 .3-4.7-1.5-8.8-1.7-13.4-.3Z M16 18.8v6.4c0 1.5-2.8 2.5-5 2.8h10" />
        <path d="m21 9 3.6-5" />
      </svg>
      콕텔로
    </>
  )
  return waterline ? (
    <Glass as={Link} variant="dock" refract={false} className="wl-brand" to="/">
      {mark}
    </Glass>
  ) : (
    <Link to="/" className="brand" aria-label="콕텔로 커뮤니티">
      {mark}
    </Link>
  )
}

export function Shell() {
  const { pathname, search } = useLocation()
  const user = useSession()
  const active = menu.findIndex((item) => item.matches(pathname))
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = header.current
    if (!element) return
    let hidden = false
    let turn = Math.max(0, window.scrollY)
    element.removeAttribute('data-hidden')
    function updateHeader() {
      const top = Math.max(0, window.scrollY)
      if (hidden) {
        turn = Math.max(turn, top)
        if (top > 24 && turn - top < 32) return
      } else {
        turn = Math.min(turn, top)
        if (top < 176 || top - turn < 144) return
      }
      hidden = !hidden
      turn = top
      element?.toggleAttribute('data-hidden', hidden)
    }
    window.addEventListener('scroll', updateHeader, { passive: true })
    return () => window.removeEventListener('scroll', updateHeader)
  }, [pathname])

  return (
    <div className="wl-site">
      <a className="skip-link" href="#main-content">
        본문으로 건너뛰기
      </a>
      <header className="wl-head" ref={header}>
        <Brand waterline />
        <WaterlineNav
          className="wl-nav"
          activeKey={menu[active]?.link ?? ''}
          aria-label="주 메뉴"
          onPointerMove={(event) => {
            if (
              event.pointerType !== 'mouse' ||
              document.documentElement.dataset.quality !== 'liquid' ||
              window.matchMedia('(prefers-reduced-motion: reduce)').matches
            )
              return
            const bar = event.currentTarget
            bar.style.setProperty(
              '--wl-glint-x',
              `${event.clientX - bar.getBoundingClientRect().left}px`,
            )
          }}
          onPointerLeave={(event) => event.currentTarget.style.removeProperty('--wl-glint-x')}
        >
          {menu.map(({ link, label, icon: Icon }, index) => (
            <Link key={link} to={link} aria-current={active === index ? 'page' : undefined}>
              <Icon size={17} aria-hidden />
              <span className="wl-nav-label">{label}</span>
            </Link>
          ))}
        </WaterlineNav>
        <nav className="wl-account-tools" aria-label="계정과 지원">
          <Glass
            as={Link}
            to="/support"
            variant="dock"
            refract={false}
            className="wl-account"
            aria-label="고객 지원"
          >
            <MessageCircle size={18} aria-hidden />
          </Glass>
          {user.data ? (
            <Glass
              as={Link}
              to="/notifications"
              variant="dock"
              refract={false}
              className="wl-account"
              aria-label="알림"
            >
              <Bell size={19} aria-hidden />
            </Glass>
          ) : (
            <Glass
              as={Link}
              to={`/login?returnTo=${encodeURIComponent(pathname + search)}`}
              variant="dock"
              refract={false}
              className="wl-account"
              aria-label="로그인"
            >
              <UserRound size={20} aria-hidden />
            </Glass>
          )}
        </nav>
      </header>
      <main id="main-content" className="wl-content">
        <RouteOutlet />
      </main>
    </div>
  )
}
