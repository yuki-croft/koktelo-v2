import { useResource } from './api/queries'
import type { Board, ManagedBoard } from './api/types'

/** 게시판 목록을 못 불러왔을 때 쓰는 기본 두 게시판(V5 시드) */
export const FALLBACK_BOARDS: ManagedBoard[] = [
  { key: 'recipes', kind: 'recipe', name: '레시피', description: '', enabled: true },
  { key: 'questions', kind: 'general', name: '질문', description: '', enabled: true },
]

/** 공개 게시판 목록(GET /boards). 불러오기 전 · 실패 시에는 기본 두 게시판을 쓴다 */
export function useBoards() {
  const result = useResource<ManagedBoard[]>('/boards')
  return { ...result, list: result.data ?? FALLBACK_BOARDS }
}

export function boardName(list: readonly ManagedBoard[], key: Board) {
  return list.find((board) => board.key === key)?.name ?? key
}

export function isRecipeBoard(list: readonly ManagedBoard[], key: Board) {
  return list.find((board) => board.key === key)?.kind === 'recipe'
}
