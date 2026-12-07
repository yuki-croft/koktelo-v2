import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { captchaVisible, isCaptchaError } from './captchaRule.ts'

const on = { provider: 'turnstile', enabled: true, siteKey: 'site' }
const off = { provider: 'turnstile', enabled: false, siteKey: '' }

describe('captchaVisible', () => {
  it('가입은 켜져 있으면 항상 보인다', () => {
    assert.equal(captchaVisible('signup', on, false), true)
    assert.equal(captchaVisible('signup', off, false), false)
    assert.equal(captchaVisible('signup', undefined, false), false)
  })
  it('로그인은 서버가 요구한 뒤부터 보인다', () => {
    assert.equal(captchaVisible('login', on, false), false)
    assert.equal(captchaVisible('login', on, true), true)
  })
  it('비밀번호 찾기 · 재설정에는 쓰지 않는다', () => {
    assert.equal(captchaVisible('forgot', on, true), false)
    assert.equal(captchaVisible('reset', on, true), false)
  })
})

describe('isCaptchaError', () => {
  it('캡챠 코드만 true', () => {
    assert.equal(isCaptchaError('CAPTCHA_REQUIRED'), true)
    assert.equal(isCaptchaError('CAPTCHA_INVALID'), true)
    assert.equal(isCaptchaError('INVALID_CREDENTIALS'), false)
    assert.equal(isCaptchaError(undefined), false)
  })
})
