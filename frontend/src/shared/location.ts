import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

export function useListLocation() {
  const [params, setParams] = useSearchParams()
  const requestedPage = Number(params.get('page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 0 ? requestedPage : 0

  function update(key: string, value: string, replace = false) {
    const nextValue = key === 'page' && value === '0' ? '' : value
    if ((params.get(key) ?? '') === nextValue) return

    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (nextValue) next.set(key, nextValue)
        else next.delete(key)
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace, preventScrollReset: true },
    )
  }

  return { params, update, page, setPage: (value: number) => update('page', String(value)) }
}

export function useDebounced(value: string) {
  const [result, setResult] = useState(value)
  useEffect(() => {
    const timeout = window.setTimeout(() => setResult(value), 220)
    return () => window.clearTimeout(timeout)
  }, [value])
  return result
}

export function internalPath(value: string | null, fallback = '/') {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback
  try {
    const target = new URL(value, window.location.origin)
    return target.origin === window.location.origin
      ? `${target.pathname}${target.search}${target.hash}`
      : fallback
  } catch {
    return fallback
  }
}
