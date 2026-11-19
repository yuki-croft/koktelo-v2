import { useEffect, useRef, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { NAV } from '../../site/nav'

/**
 * 지시문 악보 — 사이트 = 악보 묶음. 머리는 다섯 줄 오선, 메뉴는 오선 위의 음표,
 * 지금 페이지는 음표 머리(●)로 표시한다. 스크롤 = 재생: 유리 재생 헤드가 오선을 따라 페이지 진행을 보여 준다.
 */
export function ScoreShell({ children }: { children: ReactNode }) {
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      header.current?.style.setProperty('--s-progress', String(p))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div className="s-site">
      <header ref={header} className="s-head">
        <div className="s-head-row">
          <Link className="s-mark" to="/">
            콕텔로 <span>지시문 모음</span>
          </Link>
          <Link className="s-login" to="/login">
            로그인
          </Link>
        </div>
        <div className="s-staffbar">
          <span className="s-lines" aria-hidden="true" />
          <nav className="s-nav" aria-label="주 메뉴">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className="s-note">
                <span className="s-note-head" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <Glass as="span" variant="control" className="s-scrollhead" aria-hidden="true" />
        </div>
      </header>
      <main className="s-main">{children}</main>
      <footer className="s-fine">
        <span className="s-fine-mark">Fine.</span> 다시 처음부터는{' '}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        >
          맨 위로
        </a>
      </footer>
    </div>
  )
}
