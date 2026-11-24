import { useEffect } from 'react'
import { createBrowserRouter, Outlet, RouterProvider, useLocation } from 'react-router'
import { QualityProvider } from '@ds/quality/QualityProvider'
import { ThemeProvider } from '@ds/theme/ThemeProvider'
import { Shore } from './waterline/kit'
import { Catalog, Detail, Home, Recommend } from './waterline/Drinks'
import { Community, Login, Me, Post, Write } from './waterline/Journal'

function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <Shore>
      <Outlet />
    </Shore>
  )
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'cocktails', element: <Catalog /> },
      { path: 'cocktails/:slug', element: <Detail /> },
      { path: 'recommend', element: <Recommend /> },
      { path: 'community', element: <Community /> },
      { path: 'community/posts/:id', element: <Post /> },
      { path: 'community/write', element: <Write /> },
      { path: 'me', element: <Me /> },
      { path: 'login', element: <Login /> },
      { path: '*', element: <Home /> },
    ],
  },
])

/** 콕텔로 사이트 — 수면 디자인 (ADR-019). 테마 · 품질은 제품 디자인 시스템의 프로바이더를 쓰고, 자동 품질은 제약이 없으면 liquid */
export function App() {
  return (
    <ThemeProvider>
      <QualityProvider autoBest="liquid">
        <RouterProvider router={router} />
      </QualityProvider>
    </ThemeProvider>
  )
}
