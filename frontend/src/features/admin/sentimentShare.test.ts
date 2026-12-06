import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sentimentShare } from './sentimentShare.ts'

describe('sentimentShare', () => {
  it('합이 100이 되게 나눈다', () => {
    const share = sentimentShare({ positive: 1, neutral: 1, negative: 1 })
    assert.equal(share.positive + share.neutral + share.negative, 100)
    assert.equal(share.rated, 3)
  })
  it('비율대로 나눈다', () => {
    assert.deepEqual(sentimentShare({ positive: 6, neutral: 3, negative: 1 }), {
      positive: 60,
      neutral: 30,
      negative: 10,
      rated: 10,
    })
  })
  it('매긴 글이 없으면 0', () => {
    assert.deepEqual(sentimentShare({ positive: 0, neutral: 0, negative: 0 }), {
      positive: 0,
      neutral: 0,
      negative: 0,
      rated: 0,
    })
  })
})
