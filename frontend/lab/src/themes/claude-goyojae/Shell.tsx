import { ChevronDown, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { Photo } from '../../site/kit'
import { NAV } from '../../site/nav'
import { READY } from './ready'

/** Time Stood Still처럼 영문 대문자 한 단어 + 한글 — 메뉴가 전시 안내문처럼 읽힌다 */
const EN: Record<string, string> = {
  '/': 'MAIN',
  '/cocktails': 'COLLECTION',
  '/recommend': 'TONIGHT',
  '/community': 'BOARD',
  '/me': 'MY ROOM',
  '/design': 'DESIGN',
}

/**
 * 고요재 바 — 골격은 Time Stood Still(왼쪽 세로 글자 메뉴 + 오른쪽 넓은 전시 칸)과
 * Hanok Stay(가운데 이름과 부제, 화면 구석에 떠 있는 예약 창)를 합쳤다.
 */
/** 입력이 목적인 페이지 — 느린 관람 장식(세로 표어 · 오늘 밤 창)을 걷는다 */
const INPUT_PATHS = ['/community/write', '/login', '/recommend']

export function GoyojaeShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  const [lastPath, setLastPath] = useState(pathname)
  const closeRef = useRef<HTMLButtonElement>(null)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setMenu(false)
  }

  useEffect(() => {
    if (!menu) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  const list = (
    <ul className="y-menu">
      {NAV.map((item) => (
        <li key={item.to}>
          <NavLink to={item.to} end={item.to === '/'} className="y-menu-link">
            <span className="y-menu-en">{EN[item.to] ?? item.label}</span>
            <span className="y-menu-ko">{item.label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="y-site">
      <header className="y-top">
        <button type="button" className="y-menu-btn" aria-expanded={menu} aria-label="메뉴 열기" onClick={() => setMenu(true)}>
          <Menu aria-hidden="true" size={22} />
        </button>
        <Link className="y-mark" to="/">
          <span className="y-mark-name">콕텔로</span>
          <span className="y-mark-sub">HOUSE OF STILL DRINKS</span>
        </Link>
        <span className="y-top-right">
          <Link to="/login">로그인</Link>
          <Link to="/me">마이</Link>
        </span>
      </header>

      <div className="y-body">
        <nav className="y-rail" aria-label="주 메뉴">
          {list}
          {/* 표어는 둘러보는 페이지에만 — 입력하는 페이지(글쓰기 · 로그인 · 추천)에서는 폼 곁을 비운다 (D-013 M-6 반론 수용) */}
          {!INPUT_PATHS.includes(pathname) && (
            <p className="y-rail-motto" aria-hidden="true">
              고요한 한 잔의 집
            </p>
          )}
        </nav>
        <main className="y-main">{children}</main>
      </div>

      {menu && (
        <Glass variant="sheet" className="y-sheet" role="dialog" aria-modal="true" aria-label="메뉴">
          <button ref={closeRef} type="button" className="y-sheet-close" aria-label="메뉴 닫기" onClick={() => setMenu(false)}>
            <X aria-hidden="true" size={24} />
          </button>
          <nav aria-label="주 메뉴">{list}</nav>
        </Glass>
      )}

      <TonightWidget />

      <footer className="y-foot">
        <span>콕텔로 · 고요한 한 잔의 집</span>
        <span>시험 사이트 — 화면만 봅니다</span>
      </footer>
    </div>
  )
}

/**
 * 오늘 밤 창 — Hanok Stay 화면 구석에 떠 있는 예약 창을 "지금 가진 재료로 만들 수 있는 잔"으로.
 * 펼친 카드 ↔ 접힌 알약이 모양째 바뀐다(크기 · 모서리 · 내용이 함께). 아래로 읽어 내려가면 저절로 접혀
 * 글을 가리지 않고, 위로 올리면 다시 펼쳐진다. 직접 접고 펼친 뒤에는 스크롤이 손대지 않는다.
 */
function TonightWidget() {
  const { pathname } = useLocation()
  // 홈에서는 펼친 채로 맞이하고, 다른 페이지에서는 글을 가리지 않게 접힌 채로 시작한다
  const [open, setOpen] = useState(pathname === '/')
  const [shownFor, setShownFor] = useState(pathname)
  const touched = useRef(false)
  if (shownFor !== pathname) {
    setShownFor(pathname)
    setOpen(pathname === '/')
  }

  useEffect(() => {
    let last = window.scrollY
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const y = window.scrollY
        if (!touched.current && Math.abs(y - last) > 24) {
          // 내려 읽으면 접고, 맨 위 근처로 돌아오면 다시 펼친다(홈에서만 — 다른 페이지는 손으로 펼친다)
          if (y > last) setOpen(false)
          else if (y < 120 && window.location.hash.replace('#', '') === '/') setOpen(true)
          last = y
        }
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  // 디자인 페이지와 입력 페이지에서는 띄우지 않는다 — 추천은 이 창과 같은 내용을 본문이 이미 보여 준다
  if (pathname === '/design' || INPUT_PATHS.includes(pathname)) return null

  return (
    <Glass variant="sheet" as="aside" className="y-tonight" data-open={open || undefined} aria-label="오늘 밤 만들 수 있는 잔">
      <button
        type="button"
        className="y-tonight-head"
        aria-expanded={open}
        onClick={() => {
          touched.current = true
          setOpen((v) => !v)
        }}
      >
        <span className="y-tonight-title">오늘 밤</span>
        <span className="y-tonight-count">지금 만들 수 있는 {READY.length}잔</span>
        <ChevronDown aria-hidden="true" size={18} className="y-tonight-chev" />
      </button>
      <div className="y-tonight-body" inert={!open}>
        <ul className="y-tonight-list">
          {READY.map((c) => (
            <li key={c.slug}>
              <Link to={`/cocktails/${c.slug}`} className="y-tonight-item">
                <Photo className="y-tonight-photo" src={c.photo} alt="" ratio="1 / 1" />
                <span>
                  <span className="y-tonight-name">{c.ko}</span>
                  <span className="y-tonight-meta">
                    {c.base} · {c.abv}%
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link className="y-tonight-more" to="/recommend">
          내 재료로 더 찾기 →
        </Link>
      </div>
    </Glass>
  )
}
