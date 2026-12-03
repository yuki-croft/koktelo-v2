import { QueryClient, useQuery } from '@tanstack/react-query'
import type { Query } from '@tanstack/react-query'
import { api, ApiError, authApi } from './client'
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
  const session = useSession()
  return useQuery({
    queryKey: ['api', path],
    queryFn: ({ signal }) => api.get<T>(path, signal),
    enabled: enabled && !session.isPending,
    refetchInterval: interval,
  })
}

export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: async ({ signal }) => {
      try {
        return await authApi.getUser(signal)
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    staleTime: 60_000,
  })
}

export async function replaceSession(value: Me | null) {
  await queryClient.cancelQueries({ queryKey: sessionKey })
  queryClient.setQueryData(sessionKey, value)
  void queryClient.resetQueries({ queryKey: ['api'] })
}

authApi.onSessionExpired(() => void replaceSession(null))

export function updateSessionUser(user: Me) {
  queryClient.setQueryData<Me | null>(sessionKey, (current) => current?.id === user.id ? user : current)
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
