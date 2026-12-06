import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseEvent, readEvents, type StreamEvent } from './sse.ts'

describe('parseEvent', () => {
  it('event와 JSON data를 읽는다', () => {
    assert.deepEqual(parseEvent('event: delta\ndata: {"text":"안녕"}'), { event: 'delta', data: { text: '안녕' } })
  })
  it('JSON이 아니면 문자열, data가 없으면 무시한다', () => {
    assert.deepEqual(parseEvent('data: 그냥 글자'), { event: 'message', data: '그냥 글자' })
    assert.equal(parseEvent(': ping'), null)
  })
})

describe('readEvents', () => {
  it('조각난 스트림과 CRLF를 이어서 이벤트로 나눈다', async () => {
    const chunks = ['event: delta\r\ndata: {"t":1}\r', '\n\r\ndata: {"t":', '2}\n\nevent: done\ndata: {}']
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
        controller.close()
      },
    })
    const events: StreamEvent[] = []
    await readEvents(new Response(body), (event) => events.push(event))
    assert.deepEqual(events, [
      { event: 'delta', data: { t: 1 } },
      { event: 'message', data: { t: 2 } },
      { event: 'done', data: {} },
    ])
  })
})
