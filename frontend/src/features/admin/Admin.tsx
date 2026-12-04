import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource, useSession } from '../../shared/api/queries'
import type {
  ManagedPost,
  ManagedUser,
  ModerationAction,
  Page,
  Report,
  SupportStatistics,
  TicketSummary,
} from '../../shared/api/types'
import { useDebounced, useListLocation } from '../../shared/location'
import { boardName, useBoards } from '../../shared/boards'
import { dateText, numberText } from '../../shared/text'
import { AsyncData, FormError, PageHeading, Paging, SelectField, State } from '../../shared/ui'
import { TicketRows } from '../support/Support'
import { ManagedBoards } from './AdminBoards'
import { SearchInput } from '../../shared/SearchInput'
import { DockSwitch } from '../../design/waterline/DockSwitch'

export function SupportStats() {
  const { params, page, update, setPage } = useListLocation()
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const group = params.get('group')
  const stats = useResource<SupportStatistics>(withParams('/admin/support/stats', { from, to }))
  const evidence = useResource<Page<TicketSummary>>(
    withParams(`/admin/support/stats/groups/${segment(group ?? '')}/tickets`, {
      from,
      to,
      page,
      size: 12,
    }),
    Boolean(group),
  )
  const chosen = stats.data?.groups.find((item) => item.id === group)

  return (
    <div className="admin-screen">
      <PageHeading
        title="민원 통계"
        description="기간 내 문의를 비슷한 의견끼리 묶어 살펴봅니다."
      />
      <div className="admin-filters">
        <label className="field">
          시작일
          <input
            type="date"
            max={to || undefined}
            value={from}
            onChange={(event) => update('from', event.target.value)}
          />
        </label>
        <label className="field">
          종료일
          <input
            type="date"
            min={from || undefined}
            value={to}
            onChange={(event) => update('to', event.target.value)}
          />
        </label>
      </div>
      <AsyncData result={stats} label="민원 통계를">
        {(data) => (
          <>
            <div className="metrics">
              <div>
                전체 문의<strong>{numberText(data.totalTickets)}건</strong>
              </div>
              <div>
                의견 그룹<strong>{numberText(data.groups.length)}개</strong>
              </div>
              <div>
                분류 대기<strong>{numberText(data.unclassifiedCount)}건</strong>
              </div>
            </div>
            <section className="stats-sheet">
              <h2>의견별 문의</h2>
              {data.groups.length ? (
                <ul className="group-list">
                  {data.groups.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-pressed={group === item.id}
                        onClick={() => update('group', group === item.id ? '' : item.id)}
                      >
                        <div>
                          <strong>{item.title}</strong>
                          <span>{numberText(item.ticketCount)}건</span>
                        </div>
                        <p>{item.summary}</p>
                        {data.totalTickets > 0 && (
                          <meter
                            value={Math.min(data.totalTickets, item.ticketCount)}
                            max={data.totalTickets}
                            aria-label={`${item.title} 문의 건수`}
                          />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <State title="아직 분류된 의견이 없어요" />
              )}
              <p className="muted stats-note">
                여러 의견이 담긴 문의는 두 개 이상의 그룹에 포함될 수 있어요.
              </p>
            </section>
            {chosen && (
              <section className="stats-sheet">
                <h2>{chosen.title} · 관련 문의</h2>
                <AsyncData result={evidence} label="관련 문의를">
                  {(data) => (
                    <>
                      <TicketRows tickets={data.items} prefix="/admin/support" />
                      <Paging page={data} onPage={setPage} />
                    </>
                  )}
                </AsyncData>
              </section>
            )}
          </>
        )}
      </AsyncData>
    </div>
  )
}

type CommunityView = 'posts' | 'reports' | 'boards'
const communityViews: { value: CommunityView; label: string }[] = [
  { value: 'posts', label: '게시물' },
  { value: 'reports', label: '신고' },
  { value: 'boards', label: '게시판' },
]

export function AdminCommunity() {
  const { params, update } = useListLocation()
  const view = communityViews.find((item) => item.value === params.get('view'))?.value ?? 'posts'
  return (
    <div className="admin-screen">
      <PageHeading title="커뮤니티 운영" />
      <DockSwitch
        label="커뮤니티 운영 범위"
        value={view}
        options={communityViews}
        onChange={(next) => update('view', next === 'posts' ? '' : next)}
      />
      {view === 'posts' ? <ManagedPosts /> : view === 'reports' ? <Reports /> : <ManagedBoards />}
    </div>
  )
}

function ManagedPosts() {
  const { list: boards } = useBoards()
  const { params, page, setPage, update } = useListLocation()
  const search = useDebounced(params.get('q')?.trim() ?? '')
  const result = useResource<Page<ManagedPost>>(
    withParams('/admin/posts', { page, size: 16, q: search }),
  )
  const visibility = useMutation({
    mutationFn: (post: ManagedPost) =>
      api.patch(`/admin/posts/${segment(post.id)}`, { hidden: !post.hidden }),
    onSuccess: () => invalidate('/admin/posts', '/posts', '/cocktails'),
  })

  return (
    <div className="ops-area">
      <label className="field admin-search">
        게시물 검색
        <SearchInput
          placeholder="제목 또는 작성자"
          value={params.get('q') ?? ''}
          onSearch={(next) => update('q', next, true)}
        />
      </label>
      <AsyncData result={result} label="게시물을">
        {(data) => (
          <>
            {data.items.length ? (
              <ul className="ops-list">
                {data.items.map((post) => (
                  <li key={post.id}>
                    <div>
                      {post.hidden ? (
                        <strong>{post.title}</strong>
                      ) : (
                        <Link to={`/community/posts/${segment(post.id)}`}>
                          <strong>{post.title}</strong>
                        </Link>
                      )}
                      <small>
                        {boardName(boards, post.board)} · {post.author.nickname} ·{' '}
                        {post.hidden ? '숨김' : '공개'}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="button button-glass button-small"
                      disabled={visibility.isPending}
                      onClick={() => visibility.mutate(post)}
                    >
                      {post.hidden ? '공개 복원' : '숨기기'}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <State title="표시할 게시물이 없어요" />
            )}
            <Paging page={data} onPage={setPage} />
          </>
        )}
      </AsyncData>
      <FormError error={visibility.error} />
    </div>
  )
}

function Reports() {
  const { page, setPage, params, update } = useListLocation()
  const result = useResource<Page<Report>>(
    withParams('/admin/reports', { page, size: 16, state: params.get('state') }),
  )
  const action = useMutation({
    mutationFn: ({ id, state }: { id: string; state: Report['state'] }) =>
      api.patch(`/admin/reports/${segment(id)}`, { state }),
    onSuccess: () => invalidate('/admin/reports', '/admin/posts', '/posts'),
  })

  return (
    <div className="ops-area">
      <label className="field admin-search">
        신고 상태
        <SelectField
          value={params.get('state') ?? ''}
          onChange={(event) => update('state', event.target.value)}
        >
          <option value="">모든 상태</option>
          <option value="open">접수</option>
          <option value="dismissed">기각</option>
          <option value="actioned">처리 완료</option>
        </SelectField>
      </label>
      <AsyncData result={result} label="신고를">
        {(data) => (
          <>
            {data.items.length ? (
              <ul className="ops-list">
                {data.items.map((report) => (
                  <li key={report.id}>
                    <div>
                      <Link to={`/community/posts/${segment(report.postId)}`}>
                        <strong>{report.postTitle}</strong>
                      </Link>
                      <small>
                        {dateText(report.createdAt)} ·{' '}
                        {report.state === 'open'
                          ? '접수'
                          : report.state === 'dismissed'
                            ? '기각'
                            : '처리 완료'}
                      </small>
                      <p className="formatted-text">{report.reason}</p>
                    </div>
                    {report.state === 'open' && (
                      <div className="actions">
                        <button
                          type="button"
                          className="button button-glass button-small"
                          disabled={action.isPending}
                          onClick={() => action.mutate({ id: report.id, state: 'dismissed' })}
                        >
                          기각
                        </button>
                        <button
                          type="button"
                          className="button button-solid button-small"
                          disabled={action.isPending}
                          onClick={() => action.mutate({ id: report.id, state: 'actioned' })}
                        >
                          처리 완료
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <State title="표시할 신고가 없어요" />
            )}
            <Paging page={data} onPage={setPage} />
          </>
        )}
      </AsyncData>
      <FormError error={action.error} />
    </div>
  )
}

const userStates = { active: '활성', suspended: '임시 정지', banned: '영구 정지' }
const roles = { member: '일반 사용자', admin: '일반 관리자', master: '마스터' }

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

function UserRow({ user, accounts }: { user: ManagedUser; accounts: boolean }) {
  const [opened, setOpened] = useState(false)
  const [validation, setValidation] = useState('')
  const current = useSession().data
  const path = `/admin/users/${segment(user.id)}`
  const history = useResource<ModerationAction[]>(`${path}/moderation-history`, opened && !accounts)
  const mutation = useMutation({
    mutationFn: ({ target, payload }: { target: string; payload: unknown }) =>
      api.patch(`${path}/${target}`, payload),
    onSuccess: () => invalidate('/admin/users'),
  })
  const editable =
    user.id !== current?.id && user.role !== 'master' && (accounts || user.role === 'member')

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
        {editable &&
          (accounts ? (
            <button
              className="button button-solid button-small"
              type="button"
              disabled={mutation.isPending}
              onClick={() => {
                const targetRole = user.role === 'member' ? 'admin' : 'member'
                if (window.confirm(`이 계정을 ${roles[targetRole]}로 변경할까요?`))
                  mutation.mutate({ target: 'role', payload: { role: targetRole } })
              }}
            >
              {user.role === 'member' ? '일반 관리자 권한 부여' : '관리자 권한 회수'}
            </button>
          ) : (
            <form
              className="inline-form"
              onSubmit={(event) => {
                event.preventDefault()
                const data = new FormData(event.currentTarget)
                const status = String(data.get('status'))
                const raw = String(data.get('until') ?? '')
                const reason = String(data.get('reason') ?? '').trim()
                const until = raw ? new Date(raw) : null
                if (
                  !reason ||
                  (status === 'suspended' && (!until || until.getTime() <= Date.now()))
                ) {
                  setValidation('조치 사유와 올바른 정지 종료 시각을 확인해 주세요.')
                  return
                }
                if (status === 'banned' && !window.confirm('이 사용자를 영구 정지할까요?')) return
                setValidation('')
                mutation.mutate({
                  target: 'moderation',
                  payload: {
                    status,
                    reason,
                    suspendedUntil: status === 'suspended' ? until?.toISOString() : null,
                  },
                })
              }}
            >
              <div className="form-columns">
                <label className="field">
                  변경 상태
                  <SelectField name="status" defaultValue={user.status}>
                    {Object.entries(userStates).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </SelectField>
                </label>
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
              <button
                type="submit"
                className="button button-solid button-small"
                disabled={mutation.isPending}
              >
                조치 저장
              </button>
            </form>
          ))}
        <FormError error={mutation.error} />
        {mutation.isSuccess && (
          <p className="form-success" role="status">
            변경을 저장했어요.
          </p>
        )}
        {!accounts && opened && (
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
        )}
      </div>
    </details>
  )
}
