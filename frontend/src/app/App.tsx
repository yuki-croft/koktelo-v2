import { lazy, useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { Shell } from './Shell'
import { AdminShell } from './AdminShell'
import { ScrollPosition } from './ScrollPosition'
import { RequireSession } from './RequireSession'
import { Community } from '../features/community/Community'
import { useTheme } from '../shared/theme'
import { State } from '../shared/ui'

const Post = lazy(() =>
  import('../features/community/Post').then((module) => ({ default: module.Post })),
)
const PostEditor = lazy(() =>
  import('../features/community/PostEditor').then((module) => ({ default: module.PostEditor })),
)
const Catalog = lazy(() =>
  import('../features/catalog/Catalog').then((module) => ({ default: module.Catalog })),
)
const Ingredients = lazy(() =>
  import('../features/catalog/Ingredients').then((module) => ({ default: module.Ingredients })),
)
const AuthPage = lazy(() =>
  import('../features/account/Account').then((module) => ({ default: module.AuthPage })),
)
const MyPage = lazy(() =>
  import('../features/account/Account').then((module) => ({ default: module.MyPage })),
)
const Notifications = lazy(() =>
  import('../features/account/Account').then((module) => ({ default: module.Notifications })),
)
const SettingsPage = lazy(() =>
  import('../features/account/Account').then((module) => ({ default: module.SettingsPage })),
)
const SupportPage = lazy(() =>
  import('../features/support/Support').then((module) => ({ default: module.SupportPage })),
)
const SupportHome = lazy(() =>
  import('../features/support/SupportHome').then((module) => ({ default: module.SupportHome })),
)
const ChatRoom = lazy(() =>
  import('../features/support/Chat').then((module) => ({ default: module.ChatRoom })),
)
const TicketDetail = lazy(() =>
  import('../features/support/Support').then((module) => ({ default: module.TicketDetail })),
)
const AdminCommunity = lazy(() =>
  import('../features/admin/Admin').then((module) => ({ default: module.AdminCommunity })),
)
const AdminUsers = lazy(() =>
  import('../features/admin/Admin').then((module) => ({ default: module.AdminUsers })),
)
const SupportStats = lazy(() =>
  import('../features/admin/Admin').then((module) => ({ default: module.SupportStats })),
)

function NotFound() {
  return (
    <div className="narrow-page">
      <State
        kind="error"
        title="열 수 없는 주소예요"
        action={
          <Link to="/" className="button button-solid">
            커뮤니티로 돌아가기
          </Link>
        }
      />
    </div>
  )
}

const titles = [
  ['/cocktails', '칵테일 도감'],
  ['/ingredients', '재료 진열장'],
  ['/support', '고객 지원'],
  ['/me', '마이'],
  ['/notifications', '알림'],
  ['/settings', '설정'],
  ['/login', '로그인'],
  ['/signup', '회원가입'],
  ['/password', '비밀번호 재설정'],
  ['/admin', '운영 관리'],
]

export function App() {
  const theme = useTheme()
  const { pathname } = useLocation()

  useEffect(() => {
    document.title = `${titles.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1] ?? '바 저널'} · 콕텔로`
  }, [pathname])

  return (
    <>
      <ScrollPosition />
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Community />} />
          <Route path="community" element={<Navigate replace to="/" />} />
          <Route path="community/posts/:id" element={<Post />} />
          <Route path="cocktails/:slug?" element={<Catalog />} />
          <Route path="ingredients/:slug?" element={<Ingredients />} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="signup" element={<AuthPage mode="signup" />} />
          <Route path="password/forgot" element={<AuthPage mode="forgot" />} />
          <Route path="password/reset" element={<AuthPage mode="reset" />} />
          <Route path="settings" element={<SettingsPage {...theme} />} />
          <Route element={<RequireSession />}>
            <Route path="community/write" element={<PostEditor />} />
            <Route path="community/posts/:id/edit" element={<PostEditor />} />
            <Route path="me" element={<MyPage />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="support" element={<SupportHome />} />
            <Route path="support/new" element={<ChatRoom />} />
            <Route path="support/chats/:id" element={<ChatRoom />} />
            <Route path="support/:id" element={<TicketDetail />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<RequireSession admin />}>
          <Route path="admin" element={<AdminShell />}>
            <Route index element={<Navigate replace to="support" />} />
            <Route path="support" element={<SupportPage admin />} />
            <Route path="support/stats" element={<SupportStats />} />
            <Route path="support/:id" element={<TicketDetail admin />} />
            <Route path="community" element={<AdminCommunity />} />
            <Route path="users" element={<AdminUsers />} />
            <Route element={<RequireSession master />}>
              <Route path="accounts" element={<AdminUsers accounts />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}
