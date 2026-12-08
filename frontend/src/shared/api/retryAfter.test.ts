import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseRetryAfter, rateLimitText } from './retryAfter.ts'

describe('parseRetryAfter', () => {
  it('초 값을 읽고 소수는 올림한다', () => {
    assert.equal(parseRetryAfter('30'), 30)
    assert.equal(parseRetryAfter('1.2'), 2)
  })

  it('헤더가 없거나 초 값이 아니면 값을 돌려주지 않는다', () => {
    assert.equal(parseRetryAfter(null), undefined)
    assert.equal(parseRetryAfter('abc'), undefined)
  })
})

describe('rateLimitText', () => {
  it('대기 시간을 알면 초를 표시하고 모르면 일반 문구를 표시한다', () => {
    assert.equal(rateLimitText(30), '요청이 많아요. 30초 뒤 다시 시도해 주세요.')
    assert.equal(rateLimitText(), '요청이 많아 잠시 쉬고 있어요. 조금 뒤 다시 시도해 주세요.')
  })
})
