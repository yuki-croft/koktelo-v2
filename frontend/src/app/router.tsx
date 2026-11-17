import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { RootLayout } from './RootLayout'
import { PlaceholderPage } from './PlaceholderPage'
import { RouteErrorPage } from './RouteErrorPage'

/**
 * 라우트 표 — 소유: Claude. 경로는 FEATURES.md 사이트맵 (정보 구조는 D-002 토론에서 확정).
 *
 * 화면 연결 방법: 담당 화면을 만들면 해당 줄의 `element: <PlaceholderPage …/>`를
 * `lazy: page(() => import('../features/<x>/<Name>Page'))`로 바꾼다 (기본 내보내기 컴포넌트).
 * **이 한 줄 교체는 담당자(GPT 포함)가 직접 해도 된다** — AGENTS.md §3 예외.
 */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
})

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    // 첫 진입 화면이 lazy 라우트일 때 코드를 받는 동안 비워 둔다 (전역 로딩 표시는 앱 셸 T-0004)
    hydrateFallbackElement: null,
    children: [
      { index: true, element: <PlaceholderPage title="홈" ticket="T-0010" owner="Claude" /> },
      { path: 'cocktails', element: <PlaceholderPage title="도감" ticket="T-0012" owner="GPT" /> },
      {
        path: 'cocktails/:slug',
        element: <PlaceholderPage title="칵테일 상세" ticket="T-0011" owner="Claude" />,
      },
      {
        path: 'recommend',
        element: <PlaceholderPage title="추천" ticket="T-0020" owner="Claude" />,
      },
      {
        path: 'community',
        element: <PlaceholderPage title="커뮤니티" ticket="T-0021" owner="GPT" />,
      },
      {
        path: 'community/write',
        element: <PlaceholderPage title="글쓰기" ticket="T-0030" owner="Claude" />,
      },
      {
        path: 'community/posts/:id',
        element: <PlaceholderPage title="게시글" ticket="T-0021" owner="GPT" />,
      },
      {
        path: 'community/:board',
        element: <PlaceholderPage title="게시판" ticket="T-0021" owner="GPT" />,
      },
      {
        path: 'experts/apply',
        element: <PlaceholderPage title="전문가 신청" ticket="T-0032" owner="GPT" />,
      },
      { path: 'me', element: <PlaceholderPage title="내 정보" ticket="T-0022" owner="GPT" /> },
      { path: 'me/bar', element: <PlaceholderPage title="내 바" ticket="T-0022" owner="GPT" /> },
      {
        path: 'me/favorites',
        element: <PlaceholderPage title="즐겨찾기" ticket="T-0022" owner="GPT" />,
      },
      {
        path: 'me/settings',
        element: <PlaceholderPage title="설정" ticket="T-0022" owner="GPT" />,
      },
      { path: 'admin', element: <PlaceholderPage title="관리자" ticket="T-0032" owner="GPT" /> },
      { path: 'login', element: <PlaceholderPage title="로그인" ticket="T-0013" owner="GPT" /> },
      { path: 'signup', element: <PlaceholderPage title="회원가입" ticket="T-0013" owner="GPT" /> },
      { path: 'dev/style', lazy: page(() => import('../features/dev/style/StyleGuidePage')) },
      { path: '*', element: <PlaceholderPage title="페이지를 찾을 수 없어요" /> },
    ],
  },
])
