import { QueryClient, useQuery } from '@tanstack/react-query'
import type { Query } from '@tanstack/react-query'
import { api, ApiError } from './client'
import type { Me } from './types'

const sessionKey = ['session'] as const

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 20_000 } },
})

export function useResource<T>(
  path: string,
  enabled = true,
  interval?: (query: Query<T>) => number | false,
) {
  return useQuery({
    queryKey: ['api', path],
    queryFn: ({ signal }) => api.get<T>(path, signal),
    enabled,
    refetchInterval: interval,
  })
}

export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: async ({ signal }) => {
      try {
        return await api.get<Me>('/auth/me', signal)
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    staleTime: 60_000,
  })
}

export async function replaceSession(value: Me | null) {
  await queryClient.cancelQueries()
  queryClient.removeQueries({ queryKey: ['api'] })
  queryClient.setQueryData(sessionKey, value)
  await queryClient.invalidateQueries({ queryKey: ['api'] })
}

export function invalidate(...prefixes: string[]) {
  return queryClient.invalidateQueries({
    predicate: (query) => {
      const [scope, path] = query.queryKey
      return (
        scope === 'api' &&
        typeof path === 'string' &&
        prefixes.some((prefix) => path.startsWith(prefix))
      )
    },
  })
}
