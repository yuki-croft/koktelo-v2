import { ApiError } from './api/client'
import { rateLimitText } from './api/retryAfter'
import type { AiReplyState, TicketState } from './api/types'

export const ticketStates: Record<TicketState, string> = {
  open: '접수',
  in_progress: '확인 중',
  resolved: '처리 완료',
}
export const aiStates: Record<AiReplyState, string> = {
  pending: 'AI 답변 준비 중',
  complete: 'AI 답변 완료',
  failed: '자동 답변 실패 · 운영팀이 직접 답해요',
}
export const dateText = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(new Date(value))
export const numberText = (value: number) => value.toLocaleString('ko-KR')
export const abvText = (abv: number, estimated: boolean) =>
  estimated ? `추정 ${abv}%` : `${abv}%`
export const ABV_ESTIMATE_NOTE = '재료 도수와 계량으로 계산한 추정값이에요. 얼음이 녹는 양은 빼고 계산했어요.'

/** 일반 코드(서버가 상태만 보고 붙인 코드)는 화면에 맞는 안내로 바꾸고, 나머지는 서버 안내 문구를 그대로 쓴다 */
const GENERIC_CODES = new Set(['UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'INTERNAL_ERROR', 'INVALID_REQUEST'])

export function errorText(error: unknown) {
  if (!(error instanceof ApiError)) return '요청을 마치지 못했어요. 잠시 후 다시 시도해 주세요.'
  if (error.status === 429) return rateLimitText(error.problem.retryAfterSeconds)
  const { code, errors } = error.problem
  if (code === 'INVALID_AUTH_RESPONSE') return error.message
  if (errors?.length) return errors.map(({ message }) => message).join(' ')
  if (code && !GENERIC_CODES.has(code)) return error.message
  if (error.status === 0) return '인터넷 연결을 확인해 주세요. 서버에 연결하지 못했어요.'
  if (error.status === 401) return '로그인이 필요한 기능이에요. 로그인한 뒤 다시 시도해 주세요.'
  if (error.status === 403) return '이 계정으로는 할 수 없는 작업이에요.'
  if (error.status === 404) return '찾는 내용이 없거나 삭제됐어요.'
  if (error.status >= 500) return '서버에 잠시 문제가 생겼어요. 잠시 후 다시 시도해 주세요.'
  return error.message
}
