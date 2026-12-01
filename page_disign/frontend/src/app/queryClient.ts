import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../shared/api'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // 4xx는 다시 시도해도 같다 — 네트워크 · 5xx만 1회 재시도
      retry: (failureCount, error) =>
        failureCount < 1 &&
        !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})
