import { ApiError } from '../../shared/api/client'

const KST_DATE = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

export function isBlocked(error: unknown): error is ApiError {
  return (
    error instanceof ApiError &&
    (error.problem.code === 'ACCOUNT_SUSPENDED' || error.problem.code === 'ACCOUNT_BANNED')
  )
}

/** 정지 계정 로그인 안내: 남은 날 · 풀리는 시각(한국 시간)을 크게 보여 준다 (1-Pager 017) */
export function BlockedNotice({ error }: { error: ApiError }) {
  const { code, remainingDays, suspendedUntil } = error.problem
  if (code === 'ACCOUNT_BANNED')
    return (
      <div className="blocked-notice" role="alert">
        <strong>영구 정지된 계정이에요</strong>
        <p>운영 정책 위반으로 이 계정은 더 이상 로그인할 수 없어요.</p>
      </div>
    )
  return (
    <div className="blocked-notice" role="alert">
      <strong>이용이 잠시 정지된 계정이에요</strong>
      {remainingDays !== undefined && (
        <p className="blocked-days">
          정지 해제까지 <b>{remainingDays}일</b> 남았어요
        </p>
      )}
      {suspendedUntil && <p>{KST_DATE.format(new Date(suspendedUntil))}에 정지가 풀려요. 그 뒤에 다시 로그인해 주세요.</p>}
    </div>
  )
}
