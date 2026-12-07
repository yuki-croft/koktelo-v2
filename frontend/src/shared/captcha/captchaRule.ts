/** 캡챠 표시 규칙(1-Pager 025). DOM 없이 계산만 한다(node --test로 검사). */

export type CaptchaConfig = { provider: string; enabled: boolean; siteKey: string }

const CAPTCHA_CODES = new Set(['CAPTCHA_REQUIRED', 'CAPTCHA_INVALID'])

/** 가입은 켜져 있으면 항상, 로그인은 서버가 캡챠를 요구한 뒤부터 보여 준다. 그 밖의 화면은 쓰지 않는다. */
export function captchaVisible(mode: string, config: CaptchaConfig | undefined, requested: boolean): boolean {
  if (!config?.enabled || !config.siteKey) return false
  if (mode === 'signup') return true
  return mode === 'login' && requested
}

/** 서버 오류 코드가 캡챠 요구인가 */
export function isCaptchaError(code: string | undefined): boolean {
  return code !== undefined && CAPTCHA_CODES.has(code)
}
