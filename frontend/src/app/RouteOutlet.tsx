import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { State } from '../shared/ui'

export function RouteOutlet() {
  const { pathname } = useLocation()
  const section = pathname.split('/')[1]
  const view = section === 'cocktails' || section === 'ingredients' ? section : pathname

  return (
    <Suspense
      fallback={
        <div className="route-loading">
          <State kind="loading" title="화면을 준비하고 있어요" />
        </div>
      }
    >
      <div className="route-view" key={view}>
        <Outlet />
      </div>
    </Suspense>
  )
}
