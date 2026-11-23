import { useEffect, useState, type ReactNode } from 'react'
import { Library } from './library'
import { Link, NavLink, useLocation } from 'react-router'
import { GlassNav } from '@ds/glass/GlassNav'
import { LENS_FEEL } from '@ds/glass/lensMotion'
import { Glass } from '@ds/glass/Glass'
import { Waves, UserRound } from 'lucide-react'
import { NAV, activeNav } from '../../site/nav'
import { ME } from '../../data/community'
import type { Cocktail } from '../../data/cocktails'
export function Shore({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [saved, setSaved] = useState(ME.favorites)
  function toggle(slug: string) {
    setSaved((s) => (s.includes(slug) ? s.filter((v) => v !== slug) : [...s, slug]))
  }
  return (
    <Library.Provider value={{ saved, toggle }}>
      <div className="wl-site">
        <header className="wl-head">
          <Link className="wl-brand" to="/">
            <Waves aria-hidden="true" />
            콕텔로
          </Link>
          <GlassNav
            className="wl-nav"
            aria-label="주 메뉴"
            feel={LENS_FEEL.vivid}
            activeKey={activeNav(pathname)}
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
              <NavLink to={to} end={to === '/'} key={to}>
                <Icon size={17} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </GlassNav>
          <Link to="/login" className="wl-account" aria-label="로그인">
            <UserRound size={20} />
          </Link>
        </header>
        <main>{children}</main>
      </div>
    </Library.Provider>
  )
}
export function Rail({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Glass variant="dock" refract={false} className="wl-rail" role="group" aria-label={label}>
      {children}
    </Glass>
  )
}
export function ChoiceRail({
  label,
  items,
  selected,
  onSelect,
}: {
  label: string
  items: string[]
  selected: string
  onSelect: (item: string) => void
}) {
  return (
    <GlassNav
      role="group"
      aria-label={label}
      activeKey={selected}
      feel={LENS_FEEL.vivid}
      className="wl-rail wl-choice"
    >
      {items.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={item === selected}
          aria-current={item === selected || undefined}
          onClick={() => onSelect(item)}
        >
          {item}
        </button>
      ))}
    </GlassNav>
  )
}
export function Picture({ c, children }: { c: Cocktail; children?: ReactNode }) {
  return (
    <div className="wl-picture">
      <img src={c.photo} alt={c.ko} />
      {children}
    </div>
  )
}
export function DrinkLink({ c }: { c: Cocktail }) {
  return (
    <Link className="wl-row" to={'/cocktails/' + c.slug}>
      <img src={c.photo} alt="" loading="lazy" />
      <span>
        <strong>{c.ko}</strong>
        <small>{c.en}</small>
      </span>
      <span>
        {c.base} · {c.abv}% ↗
      </span>
    </Link>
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
  return (
    <label className="wl-file">
      사진 고르기
      <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0])} />
    </label>
  )
}
