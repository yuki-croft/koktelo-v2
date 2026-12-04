import { MessageCircle, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { segment, withParams } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import type { ChatSummary, Page, TicketSummary } from '../../shared/api/types'
import { useListLocation } from '../../shared/location'
import { dateText } from '../../shared/text'
import { AsyncData, PageHeading, Paging, State } from '../../shared/ui'
import { TicketRows } from './Support'

/** /support: AI 상담 목록(기본)과 운영팀 문의 목록 두 탭. */
export function SupportHome() {
  const { page, setPage, params, update } = useListLocation()
  const tickets = params.get('tab') === 'tickets'
  const chats = useResource<Page<ChatSummary>>(withParams('/support/chats', { page, size: 15 }), !tickets)
  const ticketPage = useResource<Page<TicketSummary>>(
    withParams('/support/tickets', { page, size: 15 }),
    tickets,
  )

  return (
    <div className="support-page">
      <PageHeading
        title="고객 지원"
        description="AI 상담사가 바로 답해 드려요. 해결이 어려우면 대화 내용 그대로 운영팀에 넘길 수 있어요."
        action={
          <Link to="/support/new" className="button button-solid">
            <Plus size={17} aria-hidden />새 상담
          </Link>
        }
      />
      <div className="glass-switch support-tabs" aria-label="고객 지원 목록">
        <button type="button" aria-pressed={!tickets} onClick={() => update('tab', '')}>
          AI 상담
        </button>
        <button type="button" aria-pressed={tickets} onClick={() => update('tab', 'tickets')}>
          운영팀 문의
        </button>
      </div>
      <div className="support-list">
        {tickets ? (
          <AsyncData result={ticketPage} label="문의를">
            {(data) => (
              <>
                <TicketRows tickets={data.items} prefix="/support" />
                <Paging page={data} onPage={setPage} />
              </>
            )}
          </AsyncData>
        ) : (
          <AsyncData result={chats} label="상담 내역을">
            {(data) => (
              <>
                <ChatRows chats={data.items} />
                <Paging page={data} onPage={setPage} />
              </>
            )}
          </AsyncData>
        )}
      </div>
    </div>
  )
}

function ChatRows({ chats }: { chats: ChatSummary[] }) {
  return chats.length ? (
    <ul className="record-list ticket-list">
      {chats.map((chat) => (
        <li key={chat.id}>
          <Link to={`/support/chats/${segment(chat.id)}`}>
            <MessageCircle size={23} strokeWidth={1.5} aria-hidden />
            <span>
              <strong>{chat.title}</strong>
              <small>
                {dateText(chat.updatedAt)}
                {chat.lastMessage ? ` · ${chat.lastMessage}` : ''}
              </small>
            </span>
            {chat.ticketId && <span className="status-chip">운영팀 연결</span>}
          </Link>
        </li>
      ))}
    </ul>
  ) : (
    <State
      title="아직 상담 내역이 없어요"
      description="새 상담을 열고 궁금한 점을 물어보세요."
      action={
        <Link to="/support/new" className="button button-glass">
          새 상담 시작
        </Link>
      }
    />
  )
}

