import { MessageCircle, Plus } from '../../shared/icons'
import { Link } from 'react-router'
import { segment, withParams } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import type { ChatSummary, Page, TicketSummary } from '../../shared/api/types'
import { useListLocation } from '../../shared/location'
import { dateText } from '../../shared/text'
import { AsyncData, PageHeading, Paging, State } from '../../shared/ui'
import { TicketRows } from './Support'
import { DockSwitch } from '../../design/waterline/DockSwitch'

const supportTabs = [
  { value: 'chats', label: 'AI 상담' },
  { value: 'tickets', label: '운영팀 문의' },
] as const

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
          <div className="actions">
            <Link to="/support/new" className="button button-solid">
              <Plus size={17} aria-hidden />새 상담
            </Link>
            <Link to="/support/tickets/new" className="button button-glass">운영팀에 직접 문의</Link>
          </div>
        }
      />
      <DockSwitch
        className="support-tabs"
        label="고객 지원 목록"
        value={tickets ? 'tickets' : 'chats'}
        options={supportTabs}
        onChange={(next) => update('tab', next === 'tickets' ? 'tickets' : '')}
      />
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
      description="위의 ‘새 상담’을 눌러 궁금한 점을 물어보세요."
    />
  )
}

