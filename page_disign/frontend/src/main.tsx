import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// D-001 #4 잠정안 A: Pretendard Variable, 화면에 쓰인 글자 묶음만 받는 dynamic subset
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './design-system/tokens/index.css'
import { App } from './app/App'

async function enableMocks() {
  if (import.meta.env.VITE_USE_MOCKS === 'false') return
  const { worker } = await import('./mocks/browser')
  // MSW 3: 처리하지 않는 요청(이미지 · 글꼴 등)은 그대로 통과
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
}

const container = document.getElementById('root')
if (!container) throw new Error('#root 요소가 없습니다 (index.html 확인)')

await enableMocks()

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
