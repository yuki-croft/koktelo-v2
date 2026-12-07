import { useEffect, useRef } from 'react'

/** Cloudflare Turnstile 위젯(1-Pager 025). 스크립트는 처음 필요할 때 한 번만 불러온다. */

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loading: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')))
    script.onerror = () => {
      loading = null
      reject(new Error('turnstile load failed'))
    }
    document.head.appendChild(script)
  })
  return loading
}

type Props = {
  siteKey: string
  /** 통과하면 토큰, 만료 · 오류면 빈 문자열 */
  onToken: (token: string) => void
  /** 바뀌면 위젯을 새로 그린다(토큰은 한 번만 쓸 수 있어 실패 뒤 다시 받아야 한다) */
  resetKey: number
}

export function Turnstile({ siteKey, onToken, resetKey }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const callback = useRef(onToken)
  callback.current = onToken

  useEffect(() => {
    let widgetId: string | null = null
    let cancelled = false
    callback.current('')
    loadTurnstile()
      .then((api) => {
        if (cancelled || !container.current) return
        widgetId = api.render(container.current, {
          sitekey: siteKey,
          theme: 'auto',
          language: 'ko',
          callback: (token: string) => callback.current(token),
          'expired-callback': () => callback.current(''),
          'error-callback': () => callback.current(''),
        })
      })
      .catch(() => callback.current(''))
    return () => {
      cancelled = true
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId)
    }
  }, [siteKey, resetKey])

  return <div className="captcha" ref={container} aria-label="보안 확인" />
}
