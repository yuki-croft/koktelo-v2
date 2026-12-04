import type { AuthResponse, Me, ProblemDetail } from './types'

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

type RequestOptions = {
  body?: unknown
  signal?: AbortSignal
  token?: string
  sendCookies?: boolean
}

async function fetchJson<T>(method: string, path: string, options: RequestOptions = {}) {
  const { body, signal, token, sendCookies } = options
  const headers = new Headers({ Accept: 'application/json, application/problem+json' })
  const form = body instanceof FormData

  if (body !== undefined && !form) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      credentials: sendCookies ? 'same-origin' : 'omit',
      headers,
      signal,
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      detail: '인터넷 연결을 확인해 주세요. 서버에 연결하지 못했어요.',
    })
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
    throw new ApiError({ status: 502, code: 'INVALID_JSON', detail: '서버 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.' })
  }
}

let accessToken: string | undefined
let authVersion = 0
let queuedAuth: Promise<unknown> = Promise.resolve()
let pendingRefresh: Promise<Me | null> | undefined
let onSessionExpired = () => {}

function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.status === 401
}

// Serialize requests that can set or clear the browser's refresh cookie.
function queueAuth<T>(run: () => Promise<T>) {
  const result = queuedAuth.then(run)
  queuedAuth = result.catch(() => undefined)
  return result
}

async function fetchAuth(path: '/auth/login' | '/auth/signup' | '/auth/refresh', body?: unknown) {
  const response = await fetchJson<AuthResponse>('POST', path, { body, sendCookies: true })
  if (
    typeof response?.accessToken !== 'string' ||
    !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(response.accessToken) ||
    typeof response.user?.id !== 'string'
  ) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_AUTH_RESPONSE',
      detail: '서버의 JWT 인증 응답을 확인할 수 없어요.',
    })
  }
  return response
}

function expireSession() {
  if (!accessToken) return
  accessToken = undefined
  authVersion += 1
  onSessionExpired()
}

function refreshSession() {
  if (pendingRefresh) return pendingRefresh
  const version = authVersion
  pendingRefresh = queueAuth(async () => {
    if (version !== authVersion) return null
    try {
      const { accessToken: token, user } = await fetchAuth('/auth/refresh')
      accessToken = token
      return user
    } catch (error) {
      if (!isUnauthorized(error)) throw error
      expireSession()
      return null
    }
  }).finally(() => {
    pendingRefresh = undefined
  })
  return pendingRefresh
}

function signIn(path: '/auth/login' | '/auth/signup', body: unknown) {
  return queueAuth(async () => {
    const { accessToken: token, user } = await fetchAuth(path, body)
    accessToken = token
    authVersion += 1
    return user
  })
}

async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal) {
  const token = accessToken
  const version = authVersion
  try {
    return await fetchJson<T>(method, path, { body, signal, token })
  } catch (error) {
    if (!token || !isUnauthorized(error) || signal?.aborted || version !== authVersion) throw error

    if (token === accessToken) await refreshSession()
    signal?.throwIfAborted()
    if (!accessToken || version !== authVersion) throw error

    const retryToken = accessToken
    try {
      return await fetchJson<T>(method, path, { body, signal, token: retryToken })
    } catch (retryError) {
      if (isUnauthorized(retryError) && version === authVersion && retryToken === accessToken) {
        expireSession()
      }
      throw retryError
    }
  }
}

export type StreamEvent = { event: string; data: unknown }

async function openStream(path: string, body: unknown, token: string | undefined, signal?: AbortSignal) {
  const headers = new Headers({
    Accept: 'text/event-stream, application/json, application/problem+json',
    'Content-Type': 'application/json',
  })
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method: 'POST',
      credentials: 'omit',
      headers,
      signal,
      body: JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      detail: '인터넷 연결을 확인해 주세요. 서버에 연결하지 못했어요.',
    })
  }
  if (!response.ok || !response.body) {
    const isJson = response.headers.get('content-type')?.includes('json')
    const problem: Partial<ProblemDetail> = isJson ? await response.json().catch(() => ({})) : {}
    throw new ApiError({ ...problem, status: response.status })
  }
  return response
}

function parseEvent(raw: string): StreamEvent | null {
  let event = 'message'
  const data: string[] = []
  for (const line of raw.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim()
    else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
  }
  if (!data.length) return null
  try {
    return { event, data: JSON.parse(data.join('\n')) }
  } catch {
    return { event, data: data.join('\n') }
  }
}

async function readEvents(response: Response, onEvent: (event: StreamEvent) => void) {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer = (buffer + value).replace(/\r\n/g, '\n')
    let index = buffer.indexOf('\n\n')
    while (index >= 0) {
      const parsed = parseEvent(buffer.slice(0, index))
      buffer = buffer.slice(index + 2)
      if (parsed) onEvent(parsed)
      index = buffer.indexOf('\n\n')
    }
  }
  const rest = parseEvent(buffer.trim())
  if (rest) onEvent(rest)
}

// SSE(text/event-stream) POST. EventSource는 POST · 헤더를 못 보내서 fetch 스트림으로 읽는다.
// 스트림을 열기 전 401이면 일반 요청처럼 한 번 갱신하고 다시 연다.
async function stream(
  path: string,
  body: unknown,
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal,
) {
  const token = accessToken
  const version = authVersion
  let response: Response
  try {
    response = await openStream(path, body, token, signal)
  } catch (error) {
    if (!token || !isUnauthorized(error) || signal?.aborted || version !== authVersion) throw error
    if (token === accessToken) await refreshSession()
    signal?.throwIfAborted()
    if (!accessToken || version !== authVersion) throw error
    response = await openStream(path, body, accessToken, signal)
  }
  await readEvents(response, onEvent)
}

export const api = {
  stream,
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
  post: <T = void>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T = void>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  put: <T = void>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}

export const authApi = {
  login: (body: { email: string; password: string }) => signIn('/auth/login', body),
  signup: (body: {
    email: string
    nickname: string
    password: string
    termsAgreed: boolean
    marketingAgreed: boolean
  }) => signIn('/auth/signup', body),
  getUser: (signal: AbortSignal) => accessToken ? api.get<Me>('/auth/me', signal) : refreshSession(),
  requestPasswordReset: (email: string) => fetchJson<void>('POST', '/auth/password-reset-requests', { body: { email } }),
  resetPassword: (token: string | null, password: string) =>
    fetchJson<void>('POST', '/auth/password-resets', { body: { token, password } }),
  logout: () => queueAuth(async () => {
    try {
      await fetchJson<void>('POST', '/auth/logout', { token: accessToken, sendCookies: true })
    } catch (error) {
      if (!isUnauthorized(error)) throw error
    }
    accessToken = undefined
    authVersion += 1
  }),
  onSessionExpired: (callback: () => void) => { onSessionExpired = callback },
}
