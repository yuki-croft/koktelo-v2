import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { api, segment } from '../../shared/api/client'
import { invalidate } from '../../shared/api/queries'
import { FormError, PageHeading } from '../../shared/ui'

type TicketPrefill = { question?: string; title?: string; body?: string }

export function TicketNew() {
  const state = useLocation().state as TicketPrefill | null
  const navigate = useNavigate()
  const question = state?.question ?? ''
  const ticket = useMutation({
    mutationFn: (input: { title: string; body: string }) => api.post<{ id: string }>('/support/tickets', input),
    onSuccess: async ({ id }) => {
      await invalidate('/support')
      void navigate(`/support/${segment(id)}`)
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    ticket.mutate({ title: String(fields.get('title')).trim(), body: String(fields.get('body')).trim() })
  }

  return (
    <div className="narrow-page">
      <Link className="back-link" to="/support">고객 지원</Link>
      <PageHeading title="운영팀에 직접 문의" />
      <form className="paper-form" onSubmit={submit}>
        <label className="field">
          제목
          <input name="title" required maxLength={120} defaultValue={state?.title ?? question.slice(0, 40)} />
        </label>
        <label className="field">
          내용
          <textarea name="body" required maxLength={5000} rows={7} defaultValue={state?.body ?? question} />
        </label>
        <p className="muted">
          문의를 남기면 AI가 먼저 답을 달 수 있고, 운영팀이 이어서 확인해요. 답변을 만들기 위해 문의 내용이 외부
          AI(EXAONE)에 전달돼요.
        </p>
        <button type="submit" className="button button-solid" disabled={ticket.isPending}>문의 보내기</button>
        <FormError error={ticket.error} />
      </form>
    </div>
  )
}
