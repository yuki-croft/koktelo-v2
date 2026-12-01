import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { withParams } from '../shared/api/client'
import { useSession } from '../shared/api/queries'
import { State } from '../shared/ui'

export function RequireSession({
  admin = false,
  master = false,
}: {
  admin?: boolean
  master?: boolean
}) {
  const user = useSession()
  const { pathname, search } = useLocation()
  const login = withParams('/login', { returnTo: pathname + search })

  if (user.isPending)
    return (
      <div className="narrow-page">
        <State kind="loading" title="접근 권한 확인 중" />
      </div>
    )
  if (user.isError)
    return (
      <div className="narrow-page">
        <State
          kind="error"
          title="계정 상태를 확인할 수 없어요"
          description="서버에 연결한 뒤 다시 확인해 주세요."
          action={
            <div className="actions">
              <button
                className="button button-glass"
                type="button"
                onClick={() => void user.refetch()}
              >
                다시 시도
              </button>
              <Link className="button button-plain" to={login}>
                로그인 화면
              </Link>
            </div>
          }
        />
      </div>
    )
  if (!user.data) return <Navigate replace to={login} />
  if ((admin && user.data.role === 'member') || (master && user.data.role !== 'master'))
    return (
      <div className="narrow-page">
        <State
          kind="error"
          title="접근 권한이 없어요"
          action={
            <Link to="/" className="button button-glass">
              커뮤니티로 돌아가기
            </Link>
          }
        />
      </div>
    )
  return <Outlet />
}
