import { useState } from 'react'
import { ApiError } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import { type CaptchaConfig, captchaPhase, isCaptchaError } from '../../shared/captcha/captchaRule'

/**
 * 가입 · 로그인 화면의 캡챠 상태(1-Pager 025). 가입은 켜져 있으면 항상, 로그인은 서버가 CAPTCHA_REQUIRED를
 * 돌려준 뒤부터 위젯을 보여 준다. 토큰은 한 번만 쓸 수 있어 요청이 실패하면 위젯을 새로 그린다.
 */
export function useAuthCaptcha(mode: string, error: unknown) {
  const config = useResource<CaptchaConfig>('/meta/captcha', mode === 'signup' || mode === 'login')
  const [token, setTokenState] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const [missing, setMissing] = useState(false)
  const requested = error instanceof ApiError && isCaptchaError(error.problem.code)
  const [askedBefore, setAskedBefore] = useState(false)
  if (requested && !askedBefore) setAskedBefore(true)
  const phase = captchaPhase(mode, config, requested || askedBefore)

  return {
    phase,
    visible: phase === 'ready',
    reloadConfig: () => void config.refetch(),
    siteKey: config.data?.siteKey ?? '',
    token,
    resetKey,
    missing,
    setMissing,
    setToken: (next: string) => {
      setTokenState(next)
      if (next) setMissing(false)
    },
    reset: () => setResetKey((key) => key + 1),
  }
}
