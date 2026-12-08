import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { answerSaved, requestIdFor, streamOutcome } from './chatOutcome.ts'

describe('streamOutcome', () => {
  it('완료, 오류 이벤트, 예외, 신호 없는 종료를 구분한다', () => {
    assert.equal(streamOutcome({ sawDone: true, threw: false }), 'done')
    assert.equal(streamOutcome({ sawDone: false, errorCode: 'AI_INCOMPLETE', threw: false }), 'failed')
    assert.equal(streamOutcome({ sawDone: false, threw: true }), 'failed')
    assert.equal(streamOutcome({ sawDone: false, threw: false }), 'unknown')
  })
})

describe('answerSaved', () => {
  it('기록 마지막에 같은 질문과 그 답이 함께 있는지 확인한다', () => {
    const question = { role: 'user', content: '질문' }
    const answer = { role: 'assistant', content: '답' }
    assert.equal(answerSaved([question, answer], ' 질문 '), true)
    assert.equal(answerSaved([question], '질문'), false)
    assert.equal(answerSaved([question, answer], '다른 질문'), false)
    assert.equal(answerSaved([], '질문'), false)
  })
})

describe('requestIdFor', () => {
  it('실패한 질문을 그대로 보내면 ID를 재사용한다', () => {
    const generate = () => 'new'
    const failed = { question: '질문', requestId: 'previous' }
    assert.equal(requestIdFor(' 질문 ', failed, generate), 'previous')
    assert.equal(requestIdFor('다른 질문', failed, generate), 'new')
    assert.equal(requestIdFor('질문', null, generate), 'new')
  })
})
