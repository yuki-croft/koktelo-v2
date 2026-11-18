/**
 * 스프링 모션 — 소유: Claude. 리퀴드 글래스의 동적 모션(D-006 잠정)이 쓰는 물리 스프링.
 * 값은 M3 Expressive/Standard 모션 토큰 (androidx compose material3 `ExpressiveMotionTokens` ·
 * `StandardMotionTokens`): stiffness는 질량 1 기준, damping은 감쇠비(1 = 임계 감쇠, 튕김 없음).
 *
 * 쓰는 곳 두 가지:
 *   1. CSS 전환 — `tokens/spring.css`의 `linear()` 이징 (npm run tokens 가 이 파일로 생성)
 *   2. 요소 이동(렌즈) — `springSamples()`의 위치 · 속도 표본을 Web Animations 키프레임으로 (진행 중 방향 전환 시 속도 이어받기)
 * Node(토큰 생성기)도 이 파일을 직접 import한다 — 타입 표기 외의 TS 문법(enum 등)을 쓰지 않는다.
 */
export interface Spring {
  stiffness: number
  /** 감쇠비 ζ */
  damping: number
}

export const SPRINGS = {
  /** 작은 요소의 빠른 이동 — 눈에 띄게 튕긴다 (오버슈트 약 9%) */
  expressiveFastSpatial: { stiffness: 800, damping: 0.6 },
  /** 기본 이동 — 살짝 튕긴다 (약 1.5%) */
  expressiveDefaultSpatial: { stiffness: 380, damping: 0.8 },
  /** 큰 면의 이동 */
  expressiveSlowSpatial: { stiffness: 200, damping: 0.8 },
  /** 튕김 없는 이동 (0.2% 미만) */
  standardFastSpatial: { stiffness: 1400, damping: 0.9 },
  standardDefaultSpatial: { stiffness: 700, damping: 0.9 },
  standardSlowSpatial: { stiffness: 300, damping: 0.9 },
  /** 색 · 불투명도 · 굴절 강도 같은 효과 — 임계 감쇠 */
  fastEffects: { stiffness: 3800, damping: 1 },
  defaultEffects: { stiffness: 1600, damping: 1 },
  slowEffects: { stiffness: 800, damping: 1 },
} as const satisfies Record<string, Spring>

export type SpringName = keyof typeof SPRINGS

export interface SpringSamples {
  /** 진행률 (0 → 1, 튕기면 1을 넘는다) */
  values: number[]
  /** 진행률/초 */
  velocities: number[]
  /** 표본 간격 (ms) */
  step: number
  /** 정착까지 걸리는 시간 (ms) = (values.length - 1) × step */
  duration: number
}

/**
 * 0에서 1로 가는 감쇠 진동의 해석해 표본. 질량 1, 초기 속도 velocity(진행률/초).
 * 남은 거리와 속도가 모두 threshold 아래로 내려가면 끝 (기본 0.002 = 거리의 0.2%, 300px 이동이면 0.6px).
 */
export function springSamples(
  spring: Spring,
  {
    velocity = 0,
    fps = 60,
    threshold = 0.002,
  }: { velocity?: number; fps?: number; threshold?: number } = {},
): SpringSamples {
  const w0 = Math.sqrt(spring.stiffness)
  const z = spring.damping
  const x0 = -1 // 목표(1)에서 본 처음 위치
  const v0 = velocity

  // x(t) = 목표까지 남은 변위, v(t) = 속도
  let at: (t: number) => [number, number]
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z)
    const a = x0
    const b = (v0 + z * w0 * x0) / wd
    at = (t) => {
      const e = Math.exp(-z * w0 * t)
      const c = Math.cos(wd * t)
      const s = Math.sin(wd * t)
      const x = e * (a * c + b * s)
      const v = e * ((b * wd - z * w0 * a) * c - (a * wd + z * w0 * b) * s)
      return [x, v]
    }
  } else if (z === 1) {
    const b = v0 + w0 * x0
    at = (t) => {
      const e = Math.exp(-w0 * t)
      return [e * (x0 + b * t), e * (b - w0 * (x0 + b * t))]
    }
  } else {
    const r = Math.sqrt(z * z - 1)
    const r1 = -w0 * (z - r)
    const r2 = -w0 * (z + r)
    const c2 = (v0 - r1 * x0) / (r2 - r1)
    const c1 = x0 - c2
    at = (t) => {
      const e1 = Math.exp(r1 * t)
      const e2 = Math.exp(r2 * t)
      return [c1 * e1 + c2 * e2, c1 * r1 * e1 + c2 * r2 * e2]
    }
  }

  const step = 1000 / fps
  const values: number[] = []
  const velocities: number[] = []
  // 정착 판정: 남은 변위 + 속도/ω0 (진폭 근사)가 threshold 아래로 한 번 내려간 뒤에도 유지되는지 몇 표본 더 본다
  const maxFrames = fps * 4
  let calm = 0
  for (let i = 0; i <= maxFrames; i += 1) {
    const [x, v] = at((i * step) / 1000)
    values.push(1 + x)
    velocities.push(v)
    calm = Math.abs(x) + Math.abs(v) / w0 < threshold ? calm + 1 : 0
    if (calm >= 3 && i > 0) break
  }
  values[values.length - 1] = 1
  velocities[velocities.length - 1] = 0
  return { values, velocities, step, duration: (values.length - 1) * step }
}

/** 표본을 CSS `linear()` 이징으로 — 거리와 무관한 0→1 전환(처음 속도 0)에 쓴다 */
export function springEasing(spring: Spring): { easing: string; duration: number } {
  const { values, duration } = springSamples(spring)
  const points = values.map((v) => Number(v.toFixed(4)).toString())
  return { easing: `linear(${points.join(', ')})`, duration: Math.round(duration) }
}

/** 경과 시간(ms)의 위치 · 속도 (표본 사이 선형 보간) */
export function sampleAt(
  samples: SpringSamples,
  elapsed: number,
): { value: number; velocity: number } {
  const last = samples.values.length - 1
  const f = Math.min(Math.max(elapsed / samples.step, 0), last)
  const i = Math.floor(f)
  const j = Math.min(i + 1, last)
  const k = f - i
  const lerp = (arr: number[]) => (arr[i] ?? 1) + ((arr[j] ?? 1) - (arr[i] ?? 1)) * k
  return { value: lerp(samples.values), velocity: lerp(samples.velocities) }
}
