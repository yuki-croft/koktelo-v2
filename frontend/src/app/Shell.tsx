import { useEffect, useRef, type RefObject } from 'react'
import { Bell, BookOpen, MessageCircle, MessagesSquare, UserRound } from '../shared/icons'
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
    link: '/me',
    label: '마이',
    icon: UserRound,
    matches: (path: string) => /^\/(me|settings|notifications|login|signup|password)(\/|$)/.test(path),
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
      {/* 로고: Koktelo 아래 작은 'by Community' (1-Pager 019) */}
      <span className="brand-name">
        <b>Koktelo</b>
        <small>by Community</small>
      </span>
    </>
  )
  return waterline ? (
    <Glass as={Link} variant="dock" refract={false} className="wl-brand" to="/" aria-label="Koktelo Community 홈">
      {mark}
    </Glass>
  ) : (
    <Link to="/" className="brand" aria-label="Koktelo Community 홈">
      {mark}
    </Link>
  )
}

/**
 * 하단 독 바의 빛을 커서가 아니라 고른 칸 가운데에 둔다 (1-Pager 017).
 * 칸이 바뀌면 CSS 전환(@property --wl-glint-x)으로 미끄러지고, 창 폭이 바뀌면 다시 잰다.
 */
function useSelectedGlint(header: RefObject<HTMLElement | null>, active: number) {
  useEffect(() => {
    const bar = header.current?.querySelector<HTMLElement>('.wl-nav')
    if (!bar) return
    const place = () => {
      const item = bar.querySelector<HTMLElement>(':scope > a[aria-current="page"]')
      if (item) bar.style.setProperty('--wl-glint-x', `${item.offsetLeft + item.offsetWidth / 2}px`)
      else bar.style.removeProperty('--wl-glint-x')
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [header, active])
}

export function Shell() {
  const { pathname, search } = useLocation()
  const user = useSession()
  const active = menu.findIndex((item) => item.matches(pathname))
  const header = useRef<HTMLElement>(null)
  useSelectedGlint(header, active)
  /** 로그인 전에는 '마이' 칸이 로그인 칸이 된다 — 머리글에 같은 로그인 버튼을 두지 않는다 */
  const loginLink = `/login?returnTo=${encodeURIComponent(pathname + search)}`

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
        >
          {menu.map(({ link, label, icon: Icon }, index) => (
            <Link
              key={link}
              to={link === '/me' && !user.data ? loginLink : link}
              aria-current={active === index ? 'page' : undefined}
            >
              <Icon size={20} aria-hidden />
              <span className="wl-nav-label">{link === '/me' && !user.data ? '로그인' : label}</span>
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
          {user.data && (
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
          )}
        </nav>
      </header>
      <main id="main-content" className="wl-content">
        <RouteOutlet />
      </main>
    </div>
  )
}
