import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource } from '../../shared/api/queries'
import type { ManagedPost, Page, Report } from '../../shared/api/types'
import { useDebounced, useListLocation } from '../../shared/location'
import { boardName, useBoards } from '../../shared/boards'
import { dateText } from '../../shared/text'
import { AsyncData, FormError, PageHeading, Paging, State } from '../../shared/ui'
import { ManagedBoards } from './AdminBoards'
import { SearchInput } from '../../shared/SearchInput'
import { DockSwitch } from '../../design/waterline/DockSwitch'
import { FilterMenu } from '../../design/waterline/FilterMenu'

/** 관리자 · 커뮤니티 운영(글 관리 · 신고 · 게시판) */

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

const reportStates = [
  { value: '', label: '모든 상태' },
  { value: 'open', label: '접수' },
  { value: 'dismissed', label: '기각' },
  { value: 'actioned', label: '처리 완료' },
] as const

const reportStateText: Record<Report['state'], string> = { open: '접수', dismissed: '기각', actioned: '처리 완료' }

function ManagedPosts() {
  const { params, page, setPage, update } = useListLocation()
  const search = useDebounced(params.get('q')?.trim() ?? '')
  const result = useResource<Page<ManagedPost>>(withParams('/admin/posts', { page, size: 16, q: search }))
  const visibility = useMutation({
    mutationFn: (post: ManagedPost) => api.patch(`/admin/posts/${segment(post.id)}`, { hidden: !post.hidden }),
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
                  <PostRow key={post.id} post={post} busy={visibility.isPending} onToggle={visibility.mutate} />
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

function PostRow({ post, busy, onToggle }: { post: ManagedPost; busy: boolean; onToggle: (post: ManagedPost) => void }) {
  const { list: boards } = useBoards()
  return (
    <li>
      <div>
        {post.hidden ? (
          <strong>{post.title}</strong>
        ) : (
          <Link to={`/community/posts/${segment(post.id)}`}>
            <strong>{post.title}</strong>
          </Link>
        )}
        <small>
          {boardName(boards, post.board)} · {post.author.nickname} · {post.hidden ? '숨김' : '공개'}
        </small>
      </div>
      <button type="button" className="button button-glass button-small" disabled={busy} onClick={() => onToggle(post)}>
        {post.hidden ? '공개 복원' : '숨기기'}
      </button>
    </li>
  )
}

type ReportDecision = { id: string; state: Report['state'] }

function Reports() {
  const { page, setPage, params, update } = useListLocation()
  const result = useResource<Page<Report>>(withParams('/admin/reports', { page, size: 16, state: params.get('state') }))
  const action = useMutation({
    mutationFn: ({ id, state }: ReportDecision) => api.patch(`/admin/reports/${segment(id)}`, { state }),
    onSuccess: () => invalidate('/admin/reports', '/admin/posts', '/posts'),
  })

  return (
    <div className="ops-area">
      <div className="admin-search admin-menu">
        <FilterMenu
          label="신고 상태"
          value={params.get('state') ?? ''}
          options={reportStates}
          onChange={(next) => update('state', next)}
        />
      </div>
      <AsyncData result={result} label="신고를">
        {(data) => (
          <>
            {data.items.length ? (
              <ul className="ops-list">
                {data.items.map((report) => (
                  <ReportRow key={report.id} report={report} busy={action.isPending} onDecide={action.mutate} />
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

type ReportRowProps = { report: Report; busy: boolean; onDecide: (decision: ReportDecision) => void }

function ReportRow({ report, busy, onDecide }: ReportRowProps) {
  return (
    <li>
      <div>
        <Link to={`/community/posts/${segment(report.postId)}`}>
          <strong>{report.postTitle}</strong>
        </Link>
        <small>
          {dateText(report.createdAt)} · {reportStateText[report.state]}
        </small>
        <p className="formatted-text">{report.reason}</p>
      </div>
      {report.state === 'open' && (
        <div className="actions">
          <button
            type="button"
            className="button button-glass button-small"
            disabled={busy}
            onClick={() => onDecide({ id: report.id, state: 'dismissed' })}
          >
            기각
          </button>
          <button
            type="button"
            className="button button-solid button-small"
            disabled={busy}
            onClick={() => onDecide({ id: report.id, state: 'actioned' })}
          >
            처리 완료
          </button>
        </div>
      )}
    </li>
  )
}
