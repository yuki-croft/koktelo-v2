/** 회원 조치 폼 값을 서버 요청으로 바꾼다. DOM 없이 계산만 한다(node --test로 검사). */

export type ModerationPayload = { status: string; reason: string; suspendedUntil: string | null }
export type ModerationResult = { ok: true; payload: ModerationPayload } | { ok: false; message: string }

export const MODERATION_INVALID = '조치 사유와 올바른 정지 종료 시각을 확인해 주세요.'

/** 사유는 필수, 임시 정지는 지금보다 뒤의 종료 시각이 필요하다 */
export function readModeration(status: string, untilText: string, reasonText: string, now: number): ModerationResult {
  const reason = reasonText.trim()
  const until = untilText ? new Date(untilText) : null
  const validUntil = until !== null && !Number.isNaN(until.getTime()) && until.getTime() > now
  if (!reason || (status === 'suspended' && !validUntil)) {
    return { ok: false, message: MODERATION_INVALID }
  }
  return {
    ok: true,
    payload: { status, reason, suspendedUntil: status === 'suspended' && until ? until.toISOString() : null },
  }
}
