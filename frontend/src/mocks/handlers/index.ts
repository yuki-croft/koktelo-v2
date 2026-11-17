import type { RequestHandler } from 'msw'

/**
 * 목 API 핸들러 모음 — 소유: GPT (T-0002)
 * 경로는 `/api/v1/*` (FEATURES.md §8), 응답 타입은 `shared/api/types.ts` 계약을 따른다.
 * 기능별 파일(cocktails.ts, community.ts …)에서 배열을 만들어 여기서 펼쳐 넣는다.
 */
export const handlers: RequestHandler[] = []
