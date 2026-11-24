import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import '@ds/tokens/index.css'
import './common/site.css'
import './waterline/theme.css'
import './waterline/controls.css'
import './waterline/navigation.css'
import './waterline/ingredients.css'
import './waterline/settings.css'
import './waterline/picker.css'
import './waterline/refine.css'
import './waterline/tint.css'
import { App } from './App'

const container = document.getElementById('root')
if (!container) throw new Error('#root 요소가 없습니다 (index.html 확인)')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
