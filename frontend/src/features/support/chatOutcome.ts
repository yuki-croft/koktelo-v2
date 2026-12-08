export type StreamEnd = { sawDone: boolean; errorCode?: string; threw: boolean }
export type Outcome = 'done' | 'failed' | 'unknown'

/** 완료 신호 없이 연결이 닫히면 서버에 답이 저장됐는지 다시 읽어 확인한다. */
export function streamOutcome(end: StreamEnd): Outcome {
  if (end.sawDone) return 'done'
  if (end.errorCode || end.threw) return 'failed'
  return 'unknown'
}

export function answerSaved(messages: { role: string; content: string }[], question: string): boolean {
  const last = messages.at(-1)
  const before = messages.at(-2)
  return last?.role === 'assistant' && before?.role === 'user' && before.content.trim() === question.trim()
}

export function requestIdFor(
  question: string, lastFailed: { question: string; requestId: string } | null, newId: () => string,
): string {
  return lastFailed && lastFailed.question === question.trim() ? lastFailed.requestId : newId()
}
