import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { MessagesSquare, Plus } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource } from '../../shared/api/queries'
import type { Page, Ticket, TicketState, TicketSummary } from '../../shared/api/types'
import { useListLocation } from '../../shared/location'
import { aiStates, dateText, ticketStates } from '../../shared/text'
import { AsyncData, FormError, PageHeading, Paging, SelectField, State } from '../../shared/ui'

export function SupportPage({ admin = false }: { admin?: boolean }) {
  const { page, setPage, params, update } = useListLocation()
  const prefix = admin ? '/admin/support' : '/support'
  const path = withParams(`${prefix}/tickets`, {
    page,
    size: 15,
    state: admin ? params.get('state') : undefined,
    from: admin ? params.get('from') : undefined,
    to: admin ? params.get('to') : undefined,
  })
  const result = useResource<Page<TicketSummary>>(path)

  return (
    <div className={admin ? 'admin-screen' : 'support-page'}>
      <PageHeading
        title={admin ? '문의 관리' : '고객 지원'}
        description={admin ? undefined : '문의 답변은 내 문의에서 확인할 수 있어요.'}
        action={
          admin ? (
            <Link to="/admin/support/stats" className="button button-glass">
              민원 통계
            </Link>
          ) : (
            <Link to="/support/new" className="button button-solid">
              <Plus size={17} aria-hidden />
              문의하기
            </Link>
          )
        }
      />
      {admin && (
        <div className="admin-filters">
          <label className="field">
            처리 상태
            <SelectField
              value={params.get('state') ?? ''}
              onChange={(event) => update('state', event.target.value)}
            >
              <option value="">모든 상태</option>
              {Object.entries(ticketStates).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="field">
            시작일
            <input
              type="date"
              max={params.get('to') ?? undefined}
              value={params.get('from') ?? ''}
              onChange={(event) => update('from', event.target.value)}
            />
          </label>
          <label className="field">
            종료일
            <input
              type="date"
              min={params.get('from') ?? undefined}
              value={params.get('to') ?? ''}
              onChange={(event) => update('to', event.target.value)}
            />
          </label>
        </div>
      )}
      <div className="support-list">
        <AsyncData result={result} label="문의를">
          {(data) => (
            <>
              <TicketRows tickets={data.items} prefix={prefix} />
              <Paging page={data} onPage={setPage} />
            </>
          )}
        </AsyncData>
      </div>
    </div>
  )
}

export function TicketRows({ tickets, prefix }: { tickets: TicketSummary[]; prefix: string }) {
  return tickets.length ? (
    <ul className="record-list ticket-list">
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <Link to={`${prefix}/${segment(ticket.id)}`}>
            <MessagesSquare size={23} strokeWidth={1.5} aria-hidden />
            <span>
              <strong>{ticket.title}</strong>
              <small>
                {dateText(ticket.createdAt)} · {aiStates[ticket.aiReplyState]}
              </small>
            </span>
            <span className="status-chip" data-status={ticket.state}>
              {ticketStates[ticket.state]}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  ) : (
    <State title="표시할 문의가 없어요" />
  )
}

export function NewTicket() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const mutation = useMutation({
    mutationFn: () =>
      api.post<{ id: string }>('/support/tickets', { title: title.trim(), body: body.trim() }),
    onSuccess: ({ id }) => {
      void invalidate('/support/tickets')
      void navigate(`/support/${segment(id)}`, { replace: true })
    },
  })
  return (
    <div className="narrow-page">
      <PageHeading
        title="문의하기"
        description="문의 내용은 작성자와 운영팀만 확인할 수 있어요. 접수 후 AI 답변이 자동으로 작성돼요."
      />
      <form
        className="paper-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (title.trim() && body.trim()) mutation.mutate()
        }}
      >
        <label className="field">
          문의 제목
          <input
            required
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="field">
          문의 내용
          <textarea
            required
            rows={8}
            maxLength={5000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>
        <FormError error={mutation.error} />
        <div className="actions">
          <button
            type="submit"
            className="button button-solid"
            disabled={mutation.isPending || !title.trim() || !body.trim()}
          >
            {mutation.isPending ? '보내는 중' : '문의 보내기'}
          </button>
          <Link to="/support" className="button button-glass">
            취소
          </Link>
        </div>
      </form>
    </div>
  )
}

export function TicketDetail({ admin = false }: { admin?: boolean }) {
  const { id = '' } = useParams()
  const prefix = admin ? '/admin/support' : '/support'
  const path = `${prefix}/tickets/${segment(id)}`
  const result = useResource<Ticket>(path, true, (query) =>
    query.state.data?.aiReplyState === 'pending' && !query.state.error ? 5000 : false,
  )

  return (
    <div className="narrow-page">
      <Link className="back-link" to={prefix}>
        {admin ? '문의 관리' : '내 문의'}
      </Link>
      <AsyncData result={result} label="문의 내용을">
        {(ticket) => (
          <>
            <article className="article-sheet">
              <div className="article-header">
                <span data-status={ticket.state} className="status-chip">
                  {ticketStates[ticket.state]}
                </span>
                <h1>{ticket.title}</h1>
                <p className="muted">
                  {ticket.author.nickname} · {dateText(ticket.createdAt)}
                </p>
              </div>
              <p className="formatted-text">{ticket.body}</p>
            </article>
            <section className="thread-panel">
              <h2>답변</h2>
              {ticket.aiReplyState === 'pending' && (
                <State
                  kind="loading"
                  title="AI 답변 준비 중"
                  description="답변이 등록되면 알림에서 확인할 수 있어요."
                />
              )}
              {ticket.aiReplyState === 'failed' && (
                <State
                  kind="error"
                  title="자동 답변이 지연되고 있어요"
                  description="문의는 접수됐어요. 운영팀 답변이 등록되면 알림으로 알려드려요."
                />
              )}
              {result.isError && (
                <button
                  type="button"
                  className="button button-glass"
                  onClick={() => void result.refetch()}
                >
                  답변 상태 새로고침
                </button>
              )}
              {ticket.comments.length > 0 && (
                <ul className="thread-list">
                  {ticket.comments.map((comment) => (
                    <li key={comment.id}>
                      <strong>{comment.source === 'ai' ? 'AI 자동 답변' : '운영팀'}</strong>
                      <time dateTime={comment.createdAt}>{dateText(comment.createdAt)}</time>
                      <p className="formatted-text">{comment.body}</p>
                    </li>
                  ))}
                </ul>
              )}
              {admin && <TicketOperations key={ticket.id} ticket={ticket} path={path} />}
            </section>
          </>
        )}
      </AsyncData>
    </div>
  )
}

function TicketOperations({ ticket, path }: { ticket: Ticket; path: string }) {
  const [body, setBody] = useState('')
  const [editedState, setEditedState] = useState<TicketState | null>(null)
  const state = editedState ?? ticket.state
  const mutation = useMutation({
    mutationFn: (operation: 'reply' | 'state') =>
      operation === 'reply'
        ? api.post(`${path}/comments`, { body: body.trim() })
        : api.patch(path, { state }),
    onSuccess: async (_, operation) => {
      await invalidate('/admin/support')
      if (operation === 'reply') setBody('')
      else setEditedState(null)
    },
  })

  return (
    <div className="ticket-operations">
      <form
        className="inline-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (body.trim()) mutation.mutate('reply')
        }}
      >
        <label className="field">
          운영팀 답변
          <textarea
            required
            rows={4}
            maxLength={3000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className="button button-solid"
          disabled={mutation.isPending || !body.trim()}
        >
          답변 등록
        </button>
      </form>
      <form
        className="actions"
        onSubmit={(event) => {
          event.preventDefault()
          if (state !== ticket.state) mutation.mutate('state')
        }}
      >
        <SelectField
          aria-label="문의 처리 상태"
          value={state}
          onChange={(event) => setEditedState(event.target.value as TicketState)}
        >
          {Object.entries(ticketStates).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectField>
        <button
          type="submit"
          className="button button-glass"
          disabled={mutation.isPending || state === ticket.state}
        >
          상태 저장
        </button>
      </form>
      <FormError error={mutation.error} />
    </div>
  )
}
