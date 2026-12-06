import { type FormEvent, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource, useSession } from '../../shared/api/queries'
import type { ManagedUser, ModerationAction, Page } from '../../shared/api/types'
import { useDebounced, useListLocation } from '../../shared/location'
import { dateText } from '../../shared/text'
import { AsyncData, FormError, PageHeading, Paging, State } from '../../shared/ui'
import { SearchInput } from '../../shared/SearchInput'
import { DockSwitch } from '../../design/waterline/DockSwitch'
import { FilterMenu } from '../../design/waterline/FilterMenu'
import { readModeration } from './moderationInput'

/** 관리자 · 회원 관리와 관리자 계정 */

const userStates = { active: '활성', suspended: '임시 정지', banned: '영구 정지' }
const roles = { member: '일반 사용자', admin: '일반 관리자', master: '마스터' }
const statusOptions = Object.entries(userStates).map(([value, label]) => ({ value, label }))

const accountTabs = [
  { value: 'staff', label: '관리자 목록' },
  { value: 'member', label: '권한 부여 대상' },
] as const

export function AdminUsers({ accounts = false }: { accounts?: boolean }) {
  const { page, setPage, params, update } = useListLocation()
  const search = useDebounced(params.get('q')?.trim() ?? '')
  const role =
    accounts && params.get('role') === 'member' ? 'member' : accounts ? 'staff' : undefined
  const result = useResource<Page<ManagedUser>>(
    withParams('/admin/users', { page, size: 16, q: search, role }),
  )

  return (
    <div className="admin-screen">
      <PageHeading title={accounts ? '관리자 권한' : '유저 관리'} />
      {accounts && (
        <DockSwitch
          label="계정 유형"
          value={role ?? 'staff'}
          options={accountTabs}
          onChange={(next) => update('role', next === 'member' ? 'member' : '')}
        />
      )}
      <label className="field admin-search">
        사용자 검색
        <SearchInput
          placeholder="닉네임 또는 이메일"
          value={params.get('q') ?? ''}
          onSearch={(next) => update('q', next, true)}
        />
      </label>
      <AsyncData result={result} label="사용자를">
        {(data) => (
          <>
            {data.items.length ? (
              <div className="user-list">
                {data.items.map((user) => (
                  <UserRow key={user.id} user={user} accounts={accounts} />
                ))}
              </div>
            ) : (
              <State title="표시할 사용자가 없어요" />
            )}
            <Paging page={data} onPage={setPage} />
          </>
        )}
      </AsyncData>
    </div>
  )
}

type Mutate = (input: { target: string; payload: unknown }) => void

function UserRow({ user, accounts }: { user: ManagedUser; accounts: boolean }) {
  const [opened, setOpened] = useState(false)
  const current = useSession().data
  const path = `/admin/users/${segment(user.id)}`
  const mutation = useMutation({
    mutationFn: ({ target, payload }: { target: string; payload: unknown }) => api.patch(`${path}/${target}`, payload),
    onSuccess: () => invalidate('/admin/users'),
  })
  const editable = user.id !== current?.id && user.role !== 'master' && (accounts || user.role === 'member')

  return (
    <details className="user-row" onToggle={(event) => setOpened(event.currentTarget.open)}>
      <summary>
        <span>
          <strong>{user.nickname}</strong>
          <small>{user.email}</small>
        </span>
        <span className="status-chip">{accounts ? roles[user.role] : userStates[user.status]}</span>
      </summary>
      <div className="user-row-body">
        {user.suspendedUntil && <p>정지 종료 {dateText(user.suspendedUntil)}</p>}
        {editable && accounts && <RoleButton user={user} busy={mutation.isPending} mutate={mutation.mutate} />}
        {editable && !accounts && <ModerationForm user={user} busy={mutation.isPending} mutate={mutation.mutate} />}
        <FormError error={mutation.error} />
        {mutation.isSuccess && (
          <p className="form-success" role="status">
            변경을 저장했어요.
          </p>
        )}
        {!accounts && opened && <ModerationHistory path={path} />}
      </div>
    </details>
  )
}

type ActionProps = { user: ManagedUser; busy: boolean; mutate: Mutate }

function RoleButton({ user, busy, mutate }: ActionProps) {
  const targetRole = user.role === 'member' ? 'admin' : 'member'
  return (
    <button
      className="button button-solid button-small"
      type="button"
      disabled={busy}
      onClick={() => {
        if (window.confirm(`이 계정을 ${roles[targetRole]}로 변경할까요?`))
          mutate({ target: 'role', payload: { role: targetRole } })
      }}
    >
      {user.role === 'member' ? '일반 관리자 권한 부여' : '관리자 권한 회수'}
    </button>
  )
}

function ModerationForm({ user, busy, mutate }: ActionProps) {
  const [validation, setValidation] = useState('')
  const [nextStatus, setNextStatus] = useState<string>(user.status)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const result = readModeration(nextStatus, String(data.get('until') ?? ''), String(data.get('reason') ?? ''), Date.now())
    if (!result.ok) {
      setValidation(result.message)
      return
    }
    if (nextStatus === 'banned' && !window.confirm('이 사용자를 영구 정지할까요?')) return
    setValidation('')
    mutate({ target: 'moderation', payload: result.payload })
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <div className="form-columns">
        <div className="field admin-menu">
          <FilterMenu label="변경 상태" value={nextStatus} options={statusOptions} onChange={setNextStatus} />
        </div>
        <label className="field">
          정지 종료 시각 <small>임시 정지에 필요</small>
          <input type="datetime-local" name="until" />
        </label>
      </div>
      <label className="field">
        조치 사유
        <input name="reason" maxLength={240} required />
      </label>
      {validation && (
        <p className="form-error" role="alert">
          {validation}
        </p>
      )}
      <button type="submit" className="button button-solid button-small" disabled={busy}>
        조치 저장
      </button>
    </form>
  )
}

function ModerationHistory({ path }: { path: string }) {
  const history = useResource<ModerationAction[]>(`${path}/moderation-history`)
  return (
    <>
      <h3>조치 내역</h3>
      <AsyncData result={history} label="내역을">
        {(data) =>
          data.length ? (
            <ul className="thread-list">
              {data.map((entry) => (
                <li key={entry.id}>
                  <strong>{entry.action}</strong>
                  <time>{dateText(entry.createdAt)}</time>
                  <p>{entry.reason}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">조치 내역이 없어요.</p>
          )
        }
      </AsyncData>
    </>
  )
}
