/** Retry-After 헤더의 초 값을 숫자로 읽는다. */
export function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined
  const seconds = Number(header)
  return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds) : undefined
}

export function rateLimitText(seconds?: number): string {
  return seconds
    ? `요청이 많아요. ${seconds}초 뒤 다시 시도해 주세요.`
    : '요청이 많아 잠시 쉬고 있어요. 조금 뒤 다시 시도해 주세요.'
}
