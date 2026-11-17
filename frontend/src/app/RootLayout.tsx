import { NavLink, Outlet } from 'react-router'
import styles from './RootLayout.module.css'

/**
 * 임시 레이아웃 — 앱 셸(반응형 내비 바 · 레일 · 상단 앱 바)은 T-0004에서 D-002 토론 결론에 따라 만든다.
 * 지금은 프로토타입 화면 사이를 오가기 위한 개발용 링크만 둔다.
 */
const TEMP_LINKS = [
  ['/', '홈'],
  ['/cocktails', '도감'],
  ['/recommend', '추천'],
  ['/community', '커뮤니티'],
  ['/me', '내 정보'],
  ['/dev/style', '스타일 가이드'],
] as const

export function RootLayout() {
  return (
    <div className={styles.root}>
      <a className={styles.skipLink} href="#main">
        본문으로 건너뛰기
      </a>
      <nav className={styles.tempNav} aria-label="임시 내비게이션">
        {TEMP_LINKS.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => (isActive ? styles.active : undefined)}
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
