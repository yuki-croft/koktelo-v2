import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { NAV } from '../../site/nav'
import { Loop, Note } from './marks'

/**
 * 바 노트 아카이브 — imweb Archive 템플릿의 골격.
 * 머리: 왼쪽 "목록 ···", 가운데 작은 이름 "콕텔로.", 오른쪽 "찾기". 넓은 화면은 목록 줄에 메뉴가 그대로 펼쳐지고,
 * 지금 페이지는 밑줄이나 굵기가 아니라 **펜으로 친 동그라미**로 표시된다(페이지를 옮기면 새 자리에 다시 그려진다).
 * "···"은 유리 시트로 전체 목록(번호 · 메모 포함)을 연다 — 이 후보의 유일한 리퀴드 글래스.
 */
export function ArchiveShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [lastPath, setLastPath] = useState(pathname)
  const closeRef = useRef<HTMLButtonElement>(null)
  const moreRef = useRef<HTMLButtonElement>(null)

  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const more = moreRef.current
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      more?.focus()
    }
  }, [open])

  return (
    <div className="a-site">
      <header className="a-top">
        <nav className="a-menu" aria-label="주 메뉴">
          <ul className="a-menu-list">
            {NAV.map((item, i) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.to === '/'} className="a-menu-link">
                  {({ isActive }) => (
                    <>
                      {item.label}
                      {/* key가 바뀌면 새 고리로 다시 그려진다 — 페이지마다 손이 새로 긋는 느낌 */}
                      <Loop key={isActive ? pathname : 'off'} on={isActive} seed={i} className="a-menu-loop" />
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
          <button ref={moreRef} type="button" className="a-more" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <span className="a-more-label">목록</span> <span aria-hidden="true">···</span>
          </button>
        </nav>
        <Link className="a-mark" to="/">
          콕텔로.
        </Link>
        <Link className="a-find" to="/cocktails">
          찾기
        </Link>
      </header>

      {open && (
        <Glass variant="sheet" className="a-sheet" role="dialog" aria-modal="true" aria-label="전체 목록">
          <button ref={closeRef} type="button" className="a-sheet-close" aria-label="목록 닫기" onClick={() => setOpen(false)}>
            <X aria-hidden="true" size={24} />
          </button>
          <p className="a-sheet-eyebrow">Index — 2026</p>
          <ol className="a-sheet-list">
            {NAV.map((item, i) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.to === '/'} className="a-sheet-link">
                  {({ isActive }) => (
                    <>
                      <span className="a-sheet-no">{item.no}</span>
                      <span className="a-sheet-label">
                        {item.label}
                        <Loop on={isActive} seed={i + 1} className="a-sheet-loop" />
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ol>
          <Note tilt={-5} className="a-sheet-note" delay={200}>
            오늘은 여기까지 — <Link to="/login">로그인</Link>
          </Note>
        </Glass>
      )}

      <main className="a-main">{children}</main>

      <footer className="a-foot">
        <span>콕텔로. 바 노트 아카이브</span>
        <span>(2026)</span>
      </footer>
    </div>
  )
}
