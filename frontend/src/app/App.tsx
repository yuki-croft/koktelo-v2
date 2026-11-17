import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'
import { QualityProvider } from '../design-system/quality/QualityProvider'
import { ThemeProvider } from '../design-system/theme/ThemeProvider'
import { queryClient } from './queryClient'
import { router } from './router'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <QualityProvider>
          <RouterProvider router={router} />
        </QualityProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
