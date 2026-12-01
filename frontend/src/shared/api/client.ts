import type { ProblemDetail } from './types'

export class ApiError extends Error {
  constructor(readonly problem: ProblemDetail) {
    super(problem.detail ?? problem.title ?? '요청을 처리하지 못했어요.')
    this.name = 'ApiError'
  }

  get status() {
    return this.problem.status
  }
}

type Param = string | number | boolean | null | undefined

export function withParams(path: string, values: Record<string, Param>) {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }

  return params.size ? `${path}?${params}` : path
}

export const segment = encodeURIComponent

function csrfToken() {
  const encoded = document.cookie
    .split('; ')
    .find((item) => item.startsWith('XSRF-TOKEN='))
    ?.slice(11)
  if (!encoded) return undefined
  try {
    return decodeURIComponent(encoded)
  } catch {
    return undefined
  }
}

async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal) {
  const headers = new Headers({ Accept: 'application/json, application/problem+json' })
  const form = body instanceof FormData

  if (body !== undefined && !form) headers.set('Content-Type', 'application/json')
  if (method !== 'GET') {
    const token = csrfToken()
    if (token) headers.set('X-XSRF-TOKEN', token)
  }

  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'include',
      headers,
      signal,
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', detail: '서버에 연결할 수 없어요.' })
  }

  const isJson = response.headers.get('content-type')?.includes('json')
  if (!response.ok) {
    const problem: Partial<ProblemDetail> = isJson ? await response.json().catch(() => ({})) : {}
    throw new ApiError({ ...problem, status: response.status })
  }

  if (response.status === 204) return undefined as T
  if (!isJson) {
    throw new ApiError({
      status: 502,
      code: 'NON_JSON_RESPONSE',
      detail: 'API 응답을 확인할 수 없어요.',
    })
  }
  try {
    return (await response.json()) as T
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError({ status: 502, code: 'INVALID_JSON', detail: 'API 응답을 읽을 수 없어요.' })
  }
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
  post: <T = void>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T = void>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  put: <T = void>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}
