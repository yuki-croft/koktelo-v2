import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, ApiError, segment } from '../../shared/api/client'
import type { StreamEvent } from '../../shared/api/client'
import { invalidate, useResource } from '../../shared/api/queries'
import type { Chat, ChatMessage } from '../../shared/api/types'
import { errorText } from '../../shared/text'
import { FormError, State } from '../../shared/ui'
import { Bubble, ChatComposer, ChatLocked } from './ChatParts'
import { answerSaved, requestIdFor, streamOutcome, type Outcome } from './chatOutcome'

const suggestions = [
  '비밀번호를 잊어버렸어요',
  '내 레시피를 도감에 올리고 싶어요',
  '진 베이스 칵테일 추천해 줘',
]
const phaseText = { waiting: '연결하는 중…', thinking: '생각하는 중…', streaming: '' }

type Pending = { question: string; answer: string; phase: keyof typeof phaseText }
type SetPending = (update: (current: Pending | null) => Pending | null) => void

/** /support/new · /support/chats/:id: AI 상담 채팅방(1-Pager 014). 답은 SSE로 글자가 생기는 대로 보여 준다. */
export function ChatRoom() {
  const { id } = useParams()
  const [chatId, setChatId] = useState(id)
  const chat = useResource<Chat>(`/support/chats/${segment(chatId ?? '')}`, Boolean(chatId))
  const talk = useChatStream(chatId, setChatId, Boolean(chat.data?.ticketId))
  const messages = chat.data?.messages ?? []

  useEffect(() => setChatId(id), [id])

  return (
    <div className="narrow-page chat-page">
      <Link className="back-link" to="/support">
        고객 지원
      </Link>
      <section className="chat-room" aria-label="AI 상담">
        <ChatHeader
          chat={chat.data}
          canEscalate={messages.length > 0 && !talk.pending}
          onEscalate={() => void talk.escalate()}
        />
        <div className="chat-log" aria-live="polite">
          {chatId && chat.isPending && <State kind="loading" title="상담 내용을 불러오는 중" />}
          {chatId && chat.isError && (
            <State kind="error" title="상담 내용을 불러오지 못했어요" description={errorText(chat.error)} />
          )}
          <ChatMessages messages={messages} pending={talk.pending} onSuggest={(text) => void talk.send(text)} />
        </div>
        {chat.data?.ticketId ? (
          <ChatLocked ticketId={chat.data.ticketId} />
        ) : (
          <>
            <small className="muted">
              답변을 만들기 위해 질문과 이 상담의 대화 기록이 외부 AI(EXAONE)에 전달돼요. 개인정보는 적지 말아 주세요.
            </small>
            <ChatComposer
              value={talk.input}
              busy={Boolean(talk.pending)}
              onChange={talk.setInput}
              onSend={(text) => void talk.send(text)}
            />
          </>
        )}
        <FormError error={talk.error} />
        {talk.notice && <p className="muted" role="status">{talk.notice}</p>}
        <Link className="button button-glass" to="/support/tickets/new" state={{ question: talk.question }}>
          운영팀에 직접 문의
        </Link>
      </section>
    </div>
  )
}

/** 질문 보내기 · 완료 확인 · 운영팀 넘기기. 저장 여부가 불확실하면 기록에서 확인한다. */
function useChatStream(chatId: string | undefined, setChatId: (id: string) => void, locked: boolean) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [notice, setNotice] = useState('')
  const [lastFailed, setLastFailed] = useState<{ question: string; requestId: string } | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  async function send(text: string) {
    const question = text.trim()
    if (!question || pending || locked) return
    const requestId = requestIdFor(question, lastFailed, () => crypto.randomUUID())
    setError(null)
    setNotice('')
    setInput('')
    setPending({ question, answer: '', phase: 'waiting' })
    const controller = new AbortController()
    abortRef.current = controller
    const result = await streamAnswer(chatId, question, requestId, setChatId, setPending, controller.signal)
    if (controller.signal.aborted) return
    let saved = result.outcome === 'done'
    if (result.outcome === 'unknown' && result.chatId) {
      try {
        const refreshed = await api.get<Chat>(`/support/chats/${segment(result.chatId)}`, controller.signal)
        saved = answerSaved(refreshed.messages, question)
      } catch {
        saved = false
      }
    }
    if (controller.signal.aborted) return
    if (saved) {
      setLastFailed(null)
    } else {
      setLastFailed({ question, requestId })
      setInput(question)
      if (result.outcome === 'unknown') {
        setNotice('답을 만드는 중이에요. 잠시 뒤 새로 고치거나 같은 질문을 다시 보내 주세요(중복으로 저장되지 않아요).')
      } else if (result.failure instanceof ApiError && result.failure.problem.code === 'CHAT_BUSY') {
        setError(new ApiError({ ...result.failure.problem, detail: '아직 답을 만드는 중이에요. 잠시 뒤 다시 보내 주세요.' }))
      } else {
        setError(result.failure)
      }
    }
    await invalidate(`/support/chats/${segment(result.chatId ?? '')}`, '/support/chats')
    setPending(null)
    if (!id && result.chatId) void navigate(`/support/chats/${segment(result.chatId)}`, { replace: true })
  }

  async function escalate() {
    const question = '지금까지의 대화를 운영팀에 문의로 넘길까요? 넘긴 뒤에는 이 상담을 이어갈 수 없어요.'
    if (!chatId || !window.confirm(question)) return
    setError(null)
    try {
      const { ticketId } = await api.post<{ ticketId: string }>(`/support/chats/${segment(chatId)}/escalate`)
      await invalidate('/support')
      void navigate(`/support/${segment(ticketId)}`)
    } catch (caught) {
      setError(caught)
    }
  }

  return { input, setInput, pending, error, notice, question: pending?.question ?? lastFailed?.question ?? input, send, escalate }
}

/** 상담이 없으면 먼저 만들고, 메시지를 보내 SSE 이벤트를 화면 상태로 옮긴다. 실패는 돌려준다(던지지 않음). */
async function streamAnswer(
  chatId: string | undefined,
  question: string,
  requestId: string,
  setChatId: (id: string) => void,
  setPending: SetPending,
  signal: AbortSignal,
): Promise<{ chatId?: string; outcome: Outcome; failure: unknown }> {
  let target = chatId
  let failure: unknown = null
  let sawDone = false
  let errorCode: string | undefined
  let threw = false
  const onEvent = (event: StreamEvent) => {
    if (event.event === 'thinking') setPending((p) => p && { ...p, phase: 'thinking' })
    if (event.event === 'delta') {
      const piece = (event.data as { text?: string }).text ?? ''
      setPending((p) => p && { ...p, phase: 'streaming', answer: p.answer + piece })
    }
    if (event.event === 'done') sawDone = true
    if (event.event === 'error') {
      const data = event.data as { code?: string; detail?: string }
      errorCode = data.code ?? 'AI_UNAVAILABLE'
      failure = new ApiError({ status: 409, code: errorCode, detail: data.detail })
    }
  }
  try {
    if (!target) {
      target = (await api.post<{ id: string }>('/support/chats')).id
      setChatId(target)
    }
    await api.stream(`/support/chats/${segment(target)}/messages`, { content: question, requestId }, onEvent, signal)
  } catch (caught) {
    threw = true
    failure = caught
  }
  return { chatId: target, outcome: streamOutcome({ sawDone, errorCode, threw }), failure }
}

function ChatHeader({
  chat,
  canEscalate,
  onEscalate,
}: {
  chat?: Chat
  canEscalate: boolean
  onEscalate: () => void
}) {
  return (
    <header className="chat-room-header">
      <div>
        <h1>{chat?.title ?? 'AI 상담'}</h1>
        <p className="muted">Koktelo AI 상담사 · 답변은 참고용이에요</p>
      </div>
      {chat && !chat.ticketId && (
        <button
          type="button"
          className="button button-glass button-small"
          disabled={!canEscalate}
          onClick={onEscalate}
        >
          운영팀에 문의 넘기기
        </button>
      )}
    </header>
  )
}

function ChatMessages({
  messages,
  pending,
  onSuggest,
}: {
  messages: ChatMessage[]
  pending: Pending | null
  onSuggest: (text: string) => void
}) {
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages.length, pending?.answer, pending?.phase])

  return (
    <>
      {!messages.length && !pending && (
        <div className="chat-welcome">
          <Bubble role="assistant" text="안녕하세요! Koktelo Community AI 상담사예요. 무엇을 도와드릴까요?" />
          <div className="chat-suggestions">
            {suggestions.map((text) => (
              <button
                key={text}
                type="button"
                className="button button-glass button-small"
                onClick={() => onSuggest(text)}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      )}
      {messages.map((m) => (
        <Bubble key={m.id} role={m.role} text={m.content} time={m.createdAt} />
      ))}
      {pending && (
        <>
          <Bubble role="user" text={pending.question} />
          <Bubble role="assistant" text={pending.answer} status={phaseText[pending.phase]} />
        </>
      )}
      <div ref={endRef} />
    </>
  )
}
