import type { ProblemDetail } from './types'

/**
 * API 클라이언트 — 소유: Claude
 * 화면은 이 함수들만 쓴다 (features/<x>/api.ts 에서 감싸서 사용).
 * 프로토타입에서는 MSW가, 2단계에서는 Spring이 응답한다. 화면 코드는 둘을 구분하지 않는다.
 */

const BASE = '/api/v1'

export class ApiError extends Error {
  readonly problem: ProblemDetail

  constructor(problem: ProblemDetail) {
    super(problem.detail ?? problem.title)
    this.name = 'ApiError'
    this.problem = problem
  }

  get status() {
    return this.problem.status
  }

  get code() {
    return this.problem.code
  }
}

type QueryValue = string | number | boolean | null | undefined | readonly (string | number)[]
export type Query = Record<string, QueryValue | Record<string, readonly [number, number]>>

/** 배열은 쉼표 구분, flavor 같은 범위 객체는 `key:min-max` 쉼표 구분 (types.ts CocktailListQuery 규칙) */
export function toSearchParams(query: Query | undefined): string {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) {
      if (value.length > 0) params.set(key, value.join(','))
    } else if (typeof value === 'object') {
      const ranges = Object.entries(value as Record<string, readonly [number, number]>).map(
        ([k, [min, max]]) => `${k}:${min}-${max}`,
      )
      if (ranges.length > 0) params.set(key, ranges.join(','))
    } else {
      params.set(key, String(value))
    }
  }
  const s = params.toString()
  return s ? `?${s}` : ''
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match?.[1] ? decodeURIComponent(match[1]) : null
}

interface RequestOptions {
  query?: Query
  body?: unknown
  signal?: AbortSignal
}

async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  let body: BodyInit | undefined

  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  if (method !== 'GET') {
    // Spring Security CookieCsrfTokenRepository 규약 (ARCHITECTURE.md §8)
    const csrf = readCookie('XSRF-TOKEN')
    if (csrf) headers['X-XSRF-TOKEN'] = csrf
  }

  let response: Response
  try {
    response = await fetch(`${BASE}${path}${toSearchParams(options.query)}`, {
      method,
      headers,
      body,
      credentials: 'include',
      signal: options.signal,
    })
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause
    throw new ApiError({ title: '네트워크 오류', status: 0, code: 'NETWORK_ERROR' })
  }

  if (response.status === 204) return undefined as T

  const isJson = (response.headers.get('Content-Type') ?? '').includes('json')
  const payload: unknown = isJson ? await response.json() : null

  if (!response.ok) {
    const problem =
      payload && typeof payload === 'object' && 'status' in payload
        ? (payload as ProblemDetail)
        : { title: response.statusText || '요청 실패', status: response.status, code: 'HTTP_ERROR' }
    throw new ApiError(problem)
  }

  return payload as T
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) =>
    request<T>('GET', path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body }),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
}
