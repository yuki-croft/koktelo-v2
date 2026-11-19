import { createElement, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { createHashRouter, Outlet, RouterProvider, useLocation } from 'react-router'
import { QualityContext, type QualityContextValue } from '@ds/quality/QualityContext'
import { isLabMessage } from '../shared/protocol'
import { THEME_IDS, findTheme } from '../themes/registry'
import { DESIGN_KEY, DesignContext, designSearch, loadDesign, type DesignControl, type DesignState } from './design'
import { applyTweaks, measure } from './measure'
import { DEFAULT_SCREENS } from './screens/defaults'
import { LabThemeContext, useLabTheme, type ScreenKey } from './theme'

const params = new URLSearchParams(window.location.search)
/** 비교 도구(compare.html)의 칸 안이면 'a' · 'b', 그냥 열었으면 'solo' */
const FRAME = params.get('frame') ?? 'solo'
const IN_FRAME = FRAME !== 'solo' && window.parent !== window

function readStored(): string | null {
  if (IN_FRAME) return null
  try {
    return window.localStorage.getItem(DESIGN_KEY)
  } catch {
    return null
  }
}

function report(path: string) {
  if (!IN_FRAME) return
  window.parent.postMessage({ type: 'lab:route', frame: FRAME, path }, window.location.origin)
}

function reportMeasure(theme: string) {
  if (!IN_FRAME) return
  window.parent.postMessage({ type: 'lab:measure', frame: FRAME, theme, values: measure() }, window.location.origin)
}

function Layout() {
  const theme = useLabTheme()
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    report(pathname + search)
  }, [pathname, search])
  return createElement(theme.Shell, null, <Outlet />)
}

/** 후보가 이 화면을 바꿨으면 그 화면, 아니면 기본 화면 (후보 CSS가 다시 그린다) */
function ScreenFor({ name }: { name: ScreenKey }) {
  const theme = useLabTheme()
  return createElement(theme.screens?.[name] ?? DEFAULT_SCREENS[name])
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <ScreenFor name="home" /> },
      { path: 'cocktails', element: <ScreenFor name="cocktails" /> },
      { path: 'cocktails/:slug', element: <ScreenFor name="detail" /> },
      { path: 'recommend', element: <ScreenFor name="recommend" /> },
      { path: 'community', element: <ScreenFor name="community" /> },
      { path: 'community/posts/:id', element: <ScreenFor name="post" /> },
      { path: 'community/write', element: <ScreenFor name="write" /> },
      { path: 'me', element: <ScreenFor name="me" /> },
      { path: 'login', element: <ScreenFor name="login" /> },
      { path: 'design', element: <ScreenFor name="design" /> },
      { path: '*', element: <ScreenFor name="home" /> },
    ],
  },
])

function apply(state: DesignState) {
  const root = document.documentElement
  root.dataset.theme = state.scheme
  root.dataset.quality = state.quality
  root.dataset.labTheme = state.theme
  applyTweaks(state.tweaks)
}

/**
 * 시험 사이트 = 디자인 실험 사이트. 사이트 안의 "디자인" 페이지에서 후보를 고르면
 * 모든 페이지가 그 후보의 구조 · 테마 · 요소로 바뀌고, 이 브라우저에 남는다(주소에도 남아 공유 가능).
 * 비교 도구의 칸 안에서는 도구가 보내는 메시지가 상태를 정한다.
 */
export function SiteApp() {
  const [state, setState] = useState<DesignState>(() => loadDesign(window.location.search, THEME_IDS, readStored()))

  const current = useRef(state)
  useLayoutEffect(() => {
    current.current = state
    apply(state)
    reportMeasure(state.theme)
  }, [state])

  // 그냥 연 사이트면 저장하고 주소에도 남긴다 (해시 경로는 그대로)
  useEffect(() => {
    if (IN_FRAME) return
    try {
      window.localStorage.setItem(DESIGN_KEY, JSON.stringify(state))
    } catch {
      // 저장 공간이 막혀 있어도 이번 방문 동안은 그대로 쓴다
    }
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${designSearch(state)}${window.location.hash}`)
  }, [state])

  const change = useCallback((patch: Partial<DesignState>) => {
    const now = current.current
    const next = { ...now, ...patch }
    const same =
      next.theme === now.theme &&
      next.scheme === now.scheme &&
      next.quality === now.quality &&
      JSON.stringify(next.tweaks) === JSON.stringify(now.tweaks) &&
      JSON.stringify(next.layout) === JSON.stringify(now.layout)
    if (same) return
    const whole =
      next.theme !== now.theme ||
      next.scheme !== now.scheme ||
      next.quality !== now.quality ||
      JSON.stringify(next.layout) !== JSON.stringify(now.layout)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (whole && document.startViewTransition && !reduce) {
      document.startViewTransition(() => flushSync(() => setState(next)))
    } else {
      setState(next)
    }
  }, [])

  // 간격(clamp · vw)은 폭에 따라 달라진다 — 비교 도구에 다시 재서 알린다
  useEffect(() => {
    if (!IN_FRAME) return
    let frame = 0
    function onResize() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => reportMeasure(current.current.theme))
    }
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || !isLabMessage(event.data)) return
      const message = event.data
      if (message.type === 'lab:navigate') void router.navigate(message.path)
      else if (message.type === 'lab:tweak') change({ tweaks: message.tweaks })
      else if (message.type === 'lab:state') change(message.state)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [change])

  const quality = useMemo<QualityContextValue>(
    () => ({ pref: state.quality, quality: state.quality, setPref: (pref) => change({ quality: pref === 'auto' ? 'liquid' : pref }) }),
    [state.quality, change],
  )
  const control = useMemo<DesignControl>(() => ({ state, change, inFrame: IN_FRAME }), [state, change])
  const theme = findTheme(state.theme)

  return (
    <QualityContext value={quality}>
      <DesignContext value={control}>
        <LabThemeContext value={theme}>
          <RouterProvider router={router} />
        </LabThemeContext>
      </DesignContext>
    </QualityContext>
  )
}
