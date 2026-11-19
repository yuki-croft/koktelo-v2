import { createElement, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { createHashRouter, Outlet, RouterProvider, useLocation } from 'react-router'
import { QualityContext, type QualityContextValue } from '@ds/quality/QualityContext'
import { isLabMessage, normalizeRatio, readState, tweakVars, type Measured, type SiteState, type Tweaks } from '../shared/protocol'
import { THEME_IDS, findTheme } from '../themes/registry'
import { DEFAULT_SCREENS } from './screens/defaults'
import { LabThemeContext, useLabTheme, type ScreenKey } from './theme'

const params = new URLSearchParams(window.location.search)
const FRAME = params.get('frame') ?? 'solo'

function report(path: string) {
  if (window.parent === window) return
  window.parent.postMessage({ type: 'lab:route', frame: FRAME, path }, window.location.origin)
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
      { path: '*', element: <ScreenFor name="home" /> },
    ],
  },
])

/** 디자인 조정 값을 루트 변수로 — 지난번 값은 지우고 다시 넣는다 */
const TWEAK_VARS = ['--k-radius-photo', '--k-gap', '--k-max', '--k-photo-ratio']
function applyTweaks(tweaks: Tweaks) {
  const style = document.documentElement.style
  for (const name of TWEAK_VARS) style.removeProperty(name)
  for (const [name, value] of tweakVars(tweaks)) style.setProperty(name, value)
}

/**
 * 후보가 원래 쓰는 값을 잰다 — 조정 값(인라인)을 잠깐 떼고 재서 다시 붙인다(그리기 전이라 깜빡이지 않는다).
 * clamp() · 토큰 참조도 실제 px로 풀리도록 보이지 않는 측정용 요소에 걸어 읽는다.
 */
function measure(): Measured {
  const root = document.documentElement
  const saved = TWEAK_VARS.map((name) => [name, root.style.getPropertyValue(name)] as const)
  for (const name of TWEAK_VARS) root.style.removeProperty(name)
  const probe = document.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText =
    'position:absolute;visibility:hidden;pointer-events:none;inset:0 auto auto 0;width:var(--k-gap);height:var(--k-max);border-top-left-radius:var(--k-radius-photo)'
  document.body.append(probe)
  const cs = getComputedStyle(probe)
  const values: Measured = {
    gap: parseFloat(cs.width) || 0,
    max: parseFloat(cs.height) || 0,
    radius: parseFloat(cs.borderTopLeftRadius) || 0,
    ratio: normalizeRatio(getComputedStyle(root).getPropertyValue('--k-photo-ratio')),
  }
  probe.remove()
  for (const [name, value] of saved) if (value) root.style.setProperty(name, value)
  return values
}

function reportMeasure(theme: string) {
  if (window.parent === window) return
  window.parent.postMessage({ type: 'lab:measure', frame: FRAME, theme, values: measure() }, window.location.origin)
}

function apply(state: SiteState) {
  const root = document.documentElement
  root.dataset.theme = state.scheme
  root.dataset.quality = state.quality
  root.dataset.labTheme = state.theme
}

/**
 * 시험 사이트 — 콘솔이 보내는 상태로 후보 · 라이트/다크 · 품질을 바꾼다.
 * 후보가 바뀌면 View Transition으로 사이트 전체가 한 번에 넘어간다(지원 브라우저 · 동작 줄이기 아닐 때).
 */
export function SiteApp() {
  const [state, setState] = useState<SiteState>(() => readState(window.location.search, THEME_IDS))

  const current = useRef(state)
  useLayoutEffect(() => {
    current.current = state
    apply(state)
    reportMeasure(state.theme)
  }, [state])

  // 간격(clamp · vw)은 폭에 따라 달라진다 — 폭이 바뀌면 다시 재서 알린다
  useEffect(() => {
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
      if (message.type === 'lab:navigate') {
        void router.navigate(message.path)
        return
      }
      if (message.type === 'lab:tweak') {
        applyTweaks(message.tweaks)
        return
      }
      if (message.type === 'lab:route' || message.type === 'lab:measure') return
      if (message.type !== 'lab:state') return
      const next = message.state
      const now = current.current
      if (now.theme === next.theme && now.scheme === next.scheme && now.quality === next.quality) return
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (document.startViewTransition && !reduce) {
        document.startViewTransition(() => flushSync(() => setState(next)))
      } else {
        setState(next)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const quality = useMemo<QualityContextValue>(
    () => ({ pref: state.quality, quality: state.quality, setPref: () => undefined }),
    [state.quality],
  )
  const theme = findTheme(state.theme)

  return (
    <QualityContext value={quality}>
      <LabThemeContext value={theme}>
        <RouterProvider router={router} />
      </LabThemeContext>
    </QualityContext>
  )
}

