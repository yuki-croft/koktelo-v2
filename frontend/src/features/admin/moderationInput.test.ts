import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { MODERATION_INVALID, readModeration } from './moderationInput.ts'

const NOW = Date.parse('2026-12-06T00:00:00Z')

describe('readModeration', () => {
  it('사유가 없으면 거부한다', () => {
    assert.deepEqual(readModeration('banned', '', '   ', NOW), { ok: false, message: MODERATION_INVALID })
  })
  it('임시 정지는 미래 종료 시각이 필요하다', () => {
    assert.equal(readModeration('suspended', '', '도배', NOW).ok, false)
    assert.equal(readModeration('suspended', '2026-12-05T00:00:00Z', '도배', NOW).ok, false)
    assert.equal(readModeration('suspended', 'not-a-date', '도배', NOW).ok, false)
  })
  it('임시 정지 종료 시각을 ISO로 보낸다', () => {
    assert.deepEqual(readModeration('suspended', '2026-12-08T09:00:00Z', ' 도배 ', NOW), {
      ok: true,
      payload: { status: 'suspended', reason: '도배', suspendedUntil: '2026-12-08T09:00:00.000Z' },
    })
  })
  it('임시 정지가 아니면 종료 시각을 보내지 않는다', () => {
    assert.deepEqual(readModeration('active', '2026-12-08T09:00:00Z', '해제', NOW), {
      ok: true,
      payload: { status: 'active', reason: '해제', suspendedUntil: null },
    })
  })
})
