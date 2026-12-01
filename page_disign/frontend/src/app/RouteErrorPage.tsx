import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import styles from './PlaceholderPage.module.css'

/** 라우트 렌더링 중 예외 — 화면별 오류 상태(데이터 실패)는 각 화면이 따로 가진다 */
export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : '알 수 없는 오류'

  return (
    <section className={styles.page} role="alert">
      <h1 className={styles.title}>화면을 그리는 중 문제가 생겼어요</h1>
      <p className={styles.meta}>{message}</p>
      <p className={styles.meta}>
        <Link to="/">홈으로 가기</Link>
      </p>
    </section>
  )
}
