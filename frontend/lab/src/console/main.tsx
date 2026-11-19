import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import '@ds/tokens/index.css'
import './console.css'
import { Console } from './Console'

const container = document.getElementById('root')
if (!container) throw new Error('#root 요소가 없습니다 (index.html 확인)')

createRoot(container).render(
  <StrictMode>
    <Console />
  </StrictMode>,
)
