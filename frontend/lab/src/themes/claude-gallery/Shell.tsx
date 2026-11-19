import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { activeNav, NAV } from '../../site/nav'

/**
 * 진열장 — 사이트 = 전시장. 내비는 전시 안내판(번호 붙은 전시실 목록)이다.
 * 넓은 화면: 왼쪽에 고정된 안내판 + 오른쪽 전시 공간.
 * 좁은 화면: 위에 이름과 "안내 02/05"만, 누르면 전시 안내가 유리 시트로 화면을 덮는다.
 */
export function GalleryShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const current = NAV.find((n) => n.to === activeNav(pathname)) ?? NAV[0]
  const [open, setOpen] = useState(false)
  const [lastPath, setLastPath] = useState(pathname)
  const closeRef = useRef<HTMLButtonElement>(null)

  // 경로가 바뀌면 안내 시트를 닫는다 (렌더 중 상태 맞추기 — effect 연쇄 없이)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const rooms = (
    <ol className="g-index">
      {NAV.map((item) => (
        <li key={item.to}>
          <NavLink to={item.to} end={item.to === '/'} className="g-index-link">
            <span className="g-index-no">{item.no}</span>
            <span className="g-index-rule" aria-hidden="true" />
            <span className="g-index-label">{item.label}</span>
          </NavLink>
        </li>
      ))}
    </ol>
  )

  return (
    <div className="g-site">
      <aside className="g-rail">
        <Link className="g-mark" to="/">
          콕텔로
        </Link>
        <p className="g-rail-caption">칵테일 상설 전시</p>
        <nav aria-label="전시 안내">{rooms}</nav>
        <p className="g-rail-foot">
          <Link to="/login">입장 · 로그인</Link>
        </p>
      </aside>

      <header className="g-top">
        <Link className="g-mark" to="/">
          콕텔로
        </Link>
        <button type="button" className="g-guide-btn" aria-expanded={open} onClick={() => setOpen(true)}>
          안내 <span className="g-guide-count">
            {current?.no ?? '01'} / {String(NAV.length).padStart(2, '0')}
          </span>
        </button>
      </header>

      {open && (
        <Glass variant="sheet" className="g-sheet" role="dialog" aria-modal="true" aria-label="전시 안내">
          <button ref={closeRef} type="button" className="g-sheet-close" aria-label="안내 닫기" onClick={() => setOpen(false)}>
            <X aria-hidden="true" size={24} />
          </button>
          <p className="g-rail-caption">칵테일 상설 전시</p>
          <nav aria-label="전시 안내">{rooms}</nav>
        </Glass>
      )}

      <main className="g-main">{children}</main>
    </div>
  )
}
