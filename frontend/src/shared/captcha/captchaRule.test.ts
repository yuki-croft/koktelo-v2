import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { captchaPhase, isCaptchaError } from './captchaRule.ts'

const on = { provider: 'turnstile', enabled: true, siteKey: 'site' }
const off = { provider: 'turnstile', enabled: false, siteKey: '' }
const pending = { isPending: true, isError: false }
const error = { isPending: false, isError: true }
const ready = { isPending: false, isError: false, data: on }
const disabled = { isPending: false, isError: false, data: off }

describe('captchaPhase', () => {
  it('가입은 캡챠 설정 상태를 표시한다', () => {
    assert.equal(captchaPhase('signup', pending, false), 'loading')
    assert.equal(captchaPhase('signup', error, false), 'error')
    assert.equal(captchaPhase('signup', disabled, false), 'hidden')
    assert.equal(captchaPhase('signup', ready, false), 'ready')
  })
  it('로그인은 서버가 요구한 뒤부터 보인다', () => {
    assert.equal(captchaPhase('login', ready, false), 'hidden')
    assert.equal(captchaPhase('login', error, false), 'hidden')
    assert.equal(captchaPhase('login', ready, true), 'ready')
    assert.equal(captchaPhase('login', error, true), 'error')
  })
  it('비밀번호 찾기 · 재설정에는 쓰지 않는다', () => {
    assert.equal(captchaPhase('forgot', ready, true), 'hidden')
    assert.equal(captchaPhase('reset', ready, true), 'hidden')
  })
})

describe('isCaptchaError', () => {
  it('캡챠 코드만 true', () => {
    assert.equal(isCaptchaError('CAPTCHA_REQUIRED'), true)
    assert.equal(isCaptchaError('CAPTCHA_INVALID'), true)
    assert.equal(isCaptchaError('CAPTCHA_UNAVAILABLE'), true)
    assert.equal(isCaptchaError('INVALID_CREDENTIALS'), false)
    assert.equal(isCaptchaError(undefined), false)
  })
})
