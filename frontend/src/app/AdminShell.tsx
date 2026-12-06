import { BarChart3, ClipboardList, Headphones, MessagesSquare, ShieldCheck, Users } from '../shared/icons'
import { Link, NavLink } from 'react-router'
import { useSession } from '../shared/api/queries'
import { RouteOutlet } from './RouteOutlet'
import { Brand } from './Shell'

const adminMenus = [
  { to: '/admin/support', label: '문의 관리', icon: Headphones },
  { to: '/admin/support/stats', label: '민원 통계', icon: BarChart3 },
  { to: '/admin/community', label: '커뮤니티 운영', icon: ClipboardList },
  { to: '/admin/community/opinions', label: '여론 통계', icon: MessagesSquare },
  { to: '/admin/users', label: '유저 관리', icon: Users },
  { to: '/admin/accounts', label: '관리자 권한', icon: ShieldCheck, master: true },
]

export function AdminShell() {
  const user = useSession().data
  return (
    <div className="admin-shell wl-site">
      <aside className="admin-side">
        <Brand />
        <h2>운영 관리</h2>
        <nav aria-label="관리자 메뉴">
          {adminMenus
            .filter((menu) => !menu.master || user?.role === 'master')
            .map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end>
                <Icon size={19} aria-hidden />
                {label}
              </NavLink>
            ))}
        </nav>
        <Link className="button button-glass" to="/me">
          마이로 돌아가기
        </Link>
      </aside>
      <main className="admin-main" id="main-content">
        <RouteOutlet />
      </main>
    </div>
  )
}
