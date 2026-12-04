import type { KeyboardEvent } from 'react'
import { ArrowUpRight, Headphones, UserRound } from '../../shared/icons'
import { Link } from 'react-router'
import { segment } from '../../shared/api/client'
import { dateText } from '../../shared/text'

/** AI 상담 채팅방 조각: 입력창 · 잠김 안내 · 말풍선. */
export function ChatComposer({
  value,
  busy,
  onChange,
  onSend,
}: {
  value: string
  busy: boolean
  onChange: (value: string) => void
  onSend: (text: string) => void
}) {
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      onSend(value)
    }
  }
  return (
    <form
      className="chat-composer"
      onSubmit={(event) => {
        event.preventDefault()
        onSend(value)
      }}
    >
      <textarea
        aria-label="메시지"
        rows={2}
        maxLength={2000}
        placeholder="궁금한 점을 입력하세요 (Shift+Enter 줄바꿈)"
        value={value}
        disabled={busy}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <button
        type="submit"
        className="button button-solid"
        aria-label="보내기"
        disabled={busy || !value.trim()}
      >
        <ArrowUpRight size={18} aria-hidden />
      </button>
    </form>
  )
}

export function ChatLocked({ ticketId }: { ticketId: string }) {
  return (
    <div className="chat-locked">
      <p>이 상담은 운영팀에 넘겼어요. 이어지는 답변은 문의 상세에서 확인할 수 있어요.</p>
      <Link className="button button-solid button-small" to={`/support/${segment(ticketId)}`}>
        문의 상세 보기
      </Link>
    </div>
  )
}

export function Bubble({
  role,
  text,
  time,
  status,
}: {
  role: 'user' | 'assistant'
  text: string
  time?: string
  status?: string
}) {
  const Icon = role === 'assistant' ? Headphones : UserRound
  return (
    <div className="chat-bubble" data-role={role}>
      <span className="chat-avatar" role="img" aria-label={role === 'assistant' ? 'AI 상담사' : '나'}>
        <Icon size={17} aria-hidden />
      </span>
      <div>
        {status && !text ? <p className="chat-status">{status}</p> : <p className="formatted-text">{text}</p>}
        {time && <time dateTime={time}>{dateText(time)}</time>}
      </div>
    </div>
  )
}
