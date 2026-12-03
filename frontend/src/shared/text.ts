import { ApiError } from './api/client'
import type { AiReplyState, Board, TicketState } from './api/types'

export const boards: Record<Board, string> = { recipes: '레시피', questions: '질문' }
export const ticketStates: Record<TicketState, string> = {
  open: '접수',
  in_progress: '확인 중',
  resolved: '처리 완료',
}
export const aiStates: Record<AiReplyState, string> = {
  pending: 'AI 답변 준비 중',
  complete: 'AI 답변 완료',
  failed: '자동 답변 지연',
}
export const dateText = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(new Date(value))
export const numberText = (value: number) => value.toLocaleString('ko-KR')
export const abvText = (abv: number, estimated: boolean) =>
  estimated ? `추정 ${abv}%` : `${abv}%`
export const ABV_ESTIMATE_NOTE = '재료 도수와 계량으로 계산한 추정값이에요. 얼음이 녹는 양은 빼고 계산했어요.'

export function errorText(error: unknown) {
  if (error instanceof ApiError) {
    if (error.problem.code === 'INVALID_AUTH_RESPONSE') return error.message
    if (error.status === 401) return '로그인이 필요해요.'
    if (error.status === 403) return '이 작업을 할 권한이 없어요.'
    if (error.status === 404) return '요청한 내용을 찾을 수 없어요.'
    if (error.status === 0 || error.status >= 500)
      return '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'
    return error.problem.errors?.map(({ message }) => message).join(' ') || error.message
  }
  return '요청을 완료하지 못했어요. 다시 시도해 주세요.'
}
