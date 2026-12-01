import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/pages.css'
import './styles/liquid-select.css'
import './design/waterline/index.css'
import { QualityProvider } from './design/quality/QualityProvider'
import { App } from './app/App'
import { queryClient } from './shared/api/queries'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <QualityProvider autoBest="liquid">
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QualityProvider>
    </QueryClientProvider>
  </StrictMode>,
)
