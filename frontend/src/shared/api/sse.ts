/** SSE(text/event-stream) 본문 해석. 빈 줄로 이벤트를 나누고 event:/data: 줄을 읽는다. */

export type StreamEvent = { event: string; data: unknown }

export function parseEvent(raw: string): StreamEvent | null {
  let event = 'message'
  const data: string[] = []
  for (const line of raw.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim()
    else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
  }
  if (!data.length) return null
  try {
    return { event, data: JSON.parse(data.join('\n')) }
  } catch {
    return { event, data: data.join('\n') }
  }
}

export async function readEvents(response: Response, onEvent: (event: StreamEvent) => void) {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer = (buffer + value).replace(/\r\n/g, '\n')
    let index = buffer.indexOf('\n\n')
    while (index >= 0) {
      const parsed = parseEvent(buffer.slice(0, index))
      buffer = buffer.slice(index + 2)
      if (parsed) onEvent(parsed)
      index = buffer.indexOf('\n\n')
    }
  }
  const rest = parseEvent(buffer.trim())
  if (rest) onEvent(rest)
}
