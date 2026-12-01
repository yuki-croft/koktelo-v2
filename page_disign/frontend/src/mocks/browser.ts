import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

/**
 * MSW 브라우저 워커 — 연결은 Claude(T-0001), 핸들러는 GPT(T-0002)가 handlers/index.ts에 추가한다.
 * main.tsx가 VITE_USE_MOCKS !== 'false'일 때만 시작한다.
 */
export const worker = setupWorker(...handlers)
