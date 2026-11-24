import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Library } from './library'
import { Link, useLocation } from 'react-router'
import { Glass } from '@ds/glass/Glass'
import { ImagePlus, UserRound, type LucideIcon } from 'lucide-react'
import { NAV, activeNav } from '../common/nav'
import { ME } from '../data/community'
import type { Cocktail } from '../data/cocktails'
import { WaterlineNav, type ChoiceAppearance } from './WaterlineNav'
import { IngredientGuide, IngredientName } from './IngredientGuide'

const headerScroll = { hideFromTop: 176, hideAfter: 144, revealAfter: 32, alwaysVisibleAt: 24 }

export function Shore({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const active = pathname === '/login' ? '/login' : activeNav(pathname)
  const header = useRef<HTMLElement>(null)
  const [saved, setSaved] = useState(ME.favorites)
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
        if (top > headerScroll.alwaysVisibleAt && turn - top < headerScroll.revealAfter) return
      } else {
        turn = Math.min(turn, top)
        if (top < headerScroll.hideFromTop || top - turn < headerScroll.hideAfter) return
      }
      hidden = !hidden
      turn = top
      element?.toggleAttribute('data-hidden', hidden)
    }
    window.addEventListener('scroll', updateHeader, { passive: true })
    return () => window.removeEventListener('scroll', updateHeader)
  }, [pathname])
  function toggle(slug: string) {
    setSaved((s) => (s.includes(slug) ? s.filter((v) => v !== slug) : [...s, slug]))
  }
  return (
    <Library.Provider value={{ saved, toggle }}>
      <div className="wl-site">
        <header className="wl-head" ref={header}>
          <Glass as={Link} variant="dock" refract={false} className="wl-brand" to="/">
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
          </Glass>
          <WaterlineNav
            className="wl-nav"
            aria-label="주 메뉴"
            activeKey={active}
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
                event.clientX - bar.getBoundingClientRect().left + 'px',
              )
            }}
            onPointerLeave={(event) => event.currentTarget.style.removeProperty('--wl-glint-x')}
          >
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link to={to} aria-current={active === to ? 'page' : undefined} key={to}>
                <Icon size={17} aria-hidden="true" />
                <span className="wl-nav-label">{label}</span>
              </Link>
            ))}
          </WaterlineNav>
          <Glass
            as={Link}
            variant="dock"
            refract={false}
            className="wl-account"
            to="/login"
            aria-label="로그인"
          >
            <UserRound size={20} />
          </Glass>
        </header>
        <main
          key={pathname}
          onClickCapture={(event) => {
            if (
              !(event.target instanceof Element) ||
              !event.target.closest(
                'button[aria-pressed], [role="tab"], [role="menuitemradio"], summary',
              )
            )
              return
            // 짧은 결과로 바뀌어도 브라우저가 현재 스크롤을 문서 끝으로 당기지 않게 한다.
            const main = event.currentTarget
            main.style.minHeight =
              Math.max(
                0,
                document.documentElement.clientHeight - main.getBoundingClientRect().top,
              ) + 'px'
          }}
        >
          <IngredientGuide>{children}</IngredientGuide>
        </main>
      </div>
    </Library.Provider>
  )
}
export function Rail({
  children,
  label,
  className,
}: {
  children: ReactNode
  label: string
  className: string
}) {
  return (
    <Glass
      variant="dock"
      refract={false}
      className={`wl-rail ${className}`}
      role="group"
      aria-label={label}
    >
      {children}
    </Glass>
  )
}
export function ChoiceRail({
  appearance,
  label,
  items,
  icons,
  selected,
  refract,
  onSelect,
}: {
  appearance: ChoiceAppearance
  label: string
  items: string[]
  icons?: readonly LucideIcon[]
  selected: string
  refract?: boolean
  onSelect: (item: string) => void
}) {
  return (
    <WaterlineNav
      role="group"
      aria-label={label}
      activeKey={selected}
      appearance={appearance}
      refract={refract}
      className="wl-rail wl-choice"
    >
      {items.map((item, index) => {
        const Icon = icons?.[index]
        return (
          <button
            key={item}
            type="button"
            aria-pressed={item === selected}
            aria-current={item === selected || undefined}
            onClick={() => onSelect(item)}
          >
            {Icon && <Icon size={15} aria-hidden />}
            <span className="wl-nav-label">{item}</span>
          </button>
        )
      })}
    </WaterlineNav>
  )
}
export function Picture({ c, children }: { c: Cocktail; children?: ReactNode }) {
  return (
    <div className="wl-picture">
      <img className="wl-enter" key={c.slug} src={c.photo} alt={c.ko} />
      {children}
    </div>
  )
}
export function DrinkLink({ c, explainBase = true }: { c: Cocktail; explainBase?: boolean }) {
  return (
    <div className="wl-row wl-linked-card">
      <img src={c.photo} alt="" loading="lazy" />
      <Link className="wl-stretched-link" to={'/cocktails/' + c.slug}>
        <strong>{c.ko}</strong>
        <small>{c.en}</small>
      </Link>
      <span className="wl-row-meta">
        {explainBase ? <IngredientName name={c.base} /> : c.base} · {c.abv}% ↗
      </span>
    </div>
  )
}
export function FilePhoto({ onFile }: { onFile: (url: string) => void }) {
  const [file, setFile] = useState<File>()
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    onFile(url)
    return () => URL.revokeObjectURL(url)
  }, [file, onFile])
  // 브라우저 기본 "파일 선택" 대신 테마의 알약 버튼 + 고른 파일 이름 (입력은 버튼 위에 투명하게 겹친다)
  return (
    <div className="wl-file">
      <Glass as="label" variant="dock" refract={false} className="wl-file-pick">
        <ImagePlus size={17} aria-hidden="true" />
        {file ? '다른 사진 고르기' : '사진 고르기'}
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0])} />
      </Glass>
      <span className="wl-file-name" aria-live="polite">
        {file ? file.name : '고른 사진 없음'}
      </span>
    </div>
  )
}
