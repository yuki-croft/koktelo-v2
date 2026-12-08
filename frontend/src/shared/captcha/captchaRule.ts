/** 캡챠 표시 규칙(1-Pager 025). DOM 없이 계산만 한다(node --test로 검사). */

export type CaptchaConfig = { provider: string; enabled: boolean; siteKey: string }
export type CaptchaPhase = 'hidden' | 'loading' | 'error' | 'ready'
export type ConfigState = { isPending: boolean; isError: boolean; data?: CaptchaConfig }

const CAPTCHA_CODES = new Set(['CAPTCHA_REQUIRED', 'CAPTCHA_INVALID', 'CAPTCHA_UNAVAILABLE'])

/** 가입과 캡챠가 필요한 로그인에서 설정 상태에 맞는 화면을 고른다. */
export function captchaPhase(mode: string, config: ConfigState, requested: boolean): CaptchaPhase {
  const needed = mode === 'signup' || (mode === 'login' && requested)
  if (!needed) return 'hidden'
  if (config.isError) return 'error'
  if (config.isPending || !config.data) return 'loading'
  if (!config.data.enabled || !config.data.siteKey) return 'hidden'
  return 'ready'
}

/** 서버 오류 코드가 캡챠 요구인가 */
export function isCaptchaError(code: string | undefined): boolean {
  return code !== undefined && CAPTCHA_CODES.has(code)
}
