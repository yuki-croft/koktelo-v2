/** localStorage 키 — index.html 부트 스크립트와 같아야 한다 */
export const STORAGE_KEYS = {
  theme: 'kt.theme',
  quality: 'kt.quality',
  /** D-001 스킴 비교용 (/dev/style). 결론 후 삭제 */
  scheme: 'kt.scheme',
} as const

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // 사생활 보호 모드 등에서 저장 실패 — 이번 세션에만 적용된다
  }
}
