import { useCallback, useRef, useState } from 'react'

export interface FrameResult {
  frames: number
  avgMs: number
  p95Ms: number
  fps: number
  /** 측정 환경 — 작은 창 · 초점 없는 창은 브라우저가 프레임을 묶어 결과가 왜곡된다 (D-001 M-3) */
  viewport: string
  /** 측정 내내 초점 · 표시 상태가 유지됐는가 (중간 이탈도 무효) */
  focused: boolean
}

/**
 * rAF 간격으로 프레임 시간을 잰다 (D-001 E12).
 * 한계: GPU 합성 비용이 프레임을 놓치게 만들 때만 드러난다 — 절대 성능이 아니라 품질 모드 간 비교용.
 */
export function useFrameMeter(durationMs = 5000) {
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<FrameResult | null>(null)
  const raf = useRef(0)

  const start = useCallback(() => {
    cancelAnimationFrame(raf.current)
    setRunning(true)
    setResult(null)
    const deltas: number[] = []
    let last = 0
    let begin = 0
    let clean = document.hasFocus() && !document.hidden
    const spoil = () => {
      clean = false
    }
    window.addEventListener('blur', spoil)
    document.addEventListener('visibilitychange', spoil)
    const tick = (now: number) => {
      if (!begin) begin = now
      else deltas.push(now - last)
      last = now
      if (now - begin < durationMs) {
        raf.current = requestAnimationFrame(tick)
        return
      }
      window.removeEventListener('blur', spoil)
      document.removeEventListener('visibilitychange', spoil)
      const sorted = [...deltas].sort((a, b) => a - b)
      const avg = deltas.reduce((s, d) => s + d, 0) / Math.max(deltas.length, 1)
      setResult({
        frames: deltas.length,
        avgMs: avg,
        p95Ms: sorted[Math.floor(sorted.length * 0.95)] ?? avg,
        fps: 1000 / avg,
        viewport: `${innerWidth}×${innerHeight} ×${devicePixelRatio}`,
        focused: clean && document.hasFocus(),
      })
      setRunning(false)
    }
    // 첫 프레임은 클릭 처리 비용이 섞이므로 한 프레임 쉬고 시작
    raf.current = requestAnimationFrame(() => {
      raf.current = requestAnimationFrame(tick)
    })
  }, [durationMs])

  return { running, result, start }
}
