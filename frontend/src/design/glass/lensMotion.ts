import { sampleAt, SPRINGS, springSamples, type SpringSamples } from '../motion/spring'

/**
 * 선택 렌즈 이동 — D-006 잠정 (레퍼런스: Alidoost 내비 렌즈 · Liquid Glass Switch · Liquid Gooey "Move").
 *   spring  liquid: Expressive default 스프링으로 이동, 속도만큼 진행 방향으로 늘어나고(부피 보존으로 반대 축은 줄어듦)
 *           살짝 지나쳤다 정착한다. 굴절 강도도 속도만큼 세졌다가 정착하면 원래대로 (지나가는 글자가 휜다).
 *   ease    standard: 늘어남 · 굴절 없이 표준 이징으로 미끄러진다
 *   instant lite · 동작 줄이기: 바로 옮긴다
 * 키프레임은 미리 계산해 Web Animations로 transform만 움직인다 (합성 스레드). JS는 굴절 강도만 이동 중에 갱신 — 쉬면 0.
 * 이동 중에 목적지가 바뀌면 지금 위치 · 속도를 이어받아 새 목적지로 휜다.
 */
export type LensMotionMode = 'spring' | 'ease' | 'instant'

export interface LensBox {
  x: number
  y: number
  width: number
  height: number
}

/**
 * 렌즈의 느낌 — 역할마다 상한을 따로 둘 수 있다 (D-006 M-2: 짧은 손잡이와 4칸 내비는 거리 · 문맥이 다르다).
 *   maxStretch  속도만큼 진행 방향으로 늘어나는 상한 (0.18 = 18%)
 *   maxBulge    이동 중 굴절 강도 추가분 상한 (정착 14 + 추가분)
 */
export interface LensFeel {
  maxStretch: number
  maxBulge: number
}

export const LENS_FEEL = {
  /** 잠정 기본 — GPT 비교 후보(D-006 M-2), 사용자 "일단 GPT 의견대로" (2026-11-18): 늘어남 18% · 굴절 최대 20 */
  calm: { maxStretch: 0.18, maxBulge: 6 },
  /** 비교안 — 첫 구현(823a771): 늘어남 28% · 굴절 최대 24 */
  vivid: { maxStretch: 0.28, maxBulge: 10 },
} as const satisfies Record<string, LensFeel>

/** 속도(px/s) → 늘어남. 한 칸(약 70px) 이동이면 약 9% */
const STRETCH_PER_PX = 0.00015
/** 부피 보존: 진행 방향으로 늘어난 만큼 반대 축은 이 비율로 줄어든다 */
const SQUASH = 0.3
/**
 * 속도(px/s) → 굴절 강도 추가분. 최대 강도/2(표본을 끌어오는 거리)가 베젤 폭을 넘으면
 * 베젤 안쪽 아이콘이 가장자리에 한 번 더 비친다(잔상) — 렌즈 베젤 16 기준 최대 24를 넘기지 않는다
 */
const BULGE_PER_PX = 0.006

/**
 * 이동 스프링: Expressive default (오버슈트 약 1.5%). fast(약 9%)는 4칸 이동에서 25px을 지나쳐
 * 렌즈 가장자리가 목적지 라벨 위에서 출렁여 글자가 번졌다 (D-006 E-프레임 비교) — 젤리 느낌은 늘어남이 맡는다.
 */
const LENS_SPRING = SPRINGS.expressiveDefaultSpatial

function transform(x: number, y: number, sx = 1, sy = 1): string {
  return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
}

export class LensMover {
  private pos = { x: 0, y: 0 }
  private from = { x: 0, y: 0 }
  private delta = { x: 0, y: 0 }
  private animation: Animation | null = null
  private samples: SpringSamples | null = null
  private frame = 0
  placed = false

  /**
   * sizeFromCss가 true면 크기 · 쉬는 자리는 CSS(앵커 위치)가 정하고, 이 이동기는 쉬는 자리로부터의 어긋남(transform)만 움직인다.
   * 창 크기를 끌어 바꾸는 동안에도 렌즈가 칸과 같은 레이아웃에서 계산돼 떨어지지 않는다.
   */
  constructor(
    readonly el: HTMLElement,
    private readonly displacement: () => SVGFEDisplacementMapElement | null,
    private readonly restScale: number,
    private readonly feel: LensFeel = LENS_FEEL.calm,
    private readonly sizeFromCss = false,
  ) {}

  /** 크기는 바로, 위치는 mode대로 */
  moveTo(box: LensBox, mode: LensMotionMode) {
    if (!this.sizeFromCss) {
      this.el.style.width = `${box.width}px`
      this.el.style.height = `${box.height}px`
    }
    if (!this.placed || mode === 'instant') {
      this.stop()
      this.place(box.x, box.y)
      this.placed = true
      return
    }

    const now = this.current()
    const dx = box.x - now.x
    const dy = box.y - now.y
    const distance = Math.hypot(dx, dy)
    this.stop()
    if (distance < 0.5) {
      this.place(box.x, box.y)
      return
    }

    this.from = { x: now.x, y: now.y }
    this.delta = { x: dx, y: dy }
    this.pos = { x: box.x, y: box.y }
    this.el.style.transform = transform(box.x, box.y)

    if (mode === 'ease') {
      this.animation = this.el.animate(
        [{ transform: transform(now.x, now.y) }, { transform: transform(box.x, box.y) }],
        { duration: 300, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      )
      return
    }

    // 지금 속도 중 새 방향 성분만 이어받는다 (진행률/초 단위로)
    const along = (now.vx * dx + now.vy * dy) / distance
    const samples = springSamples(LENS_SPRING, { velocity: along / distance })
    this.samples = samples
    const horizontal = Math.abs(dx) >= Math.abs(dy)
    const frames = samples.values.map((p, i) => {
      const speed = Math.abs((samples.velocities[i] ?? 0) * distance)
      const s = Math.min(this.feel.maxStretch, speed * STRETCH_PER_PX)
      const long = 1 + s
      const short = 1 - s * SQUASH
      return {
        transform: transform(
          now.x + dx * p,
          now.y + dy * p,
          horizontal ? long : short,
          horizontal ? short : long,
        ),
      }
    })
    this.animation = this.el.animate(frames, { duration: samples.duration, easing: 'linear' })
    this.animation.addEventListener('finish', () => this.settle())
    this.followSpeed(distance)
  }

  /**
   * 쉬는 자리가 (dx, dy)만큼 옮겨졌을 때(sizeFromCss) — 지금 화면 위치는 그대로 두고 어긋남 좌표만 바꾼다.
   * 이어서 moveTo({x: 0, y: 0})를 부르면 지금 보이는 곳에서 새 쉬는 자리로 미끄러진다.
   */
  rebase(dx: number, dy: number) {
    const now = this.current()
    this.stop()
    this.place(now.x + dx, now.y + dy)
  }

  stop() {
    cancelAnimationFrame(this.frame)
    if (this.animation) {
      this.animation.cancel()
      this.animation = null
    }
    this.samples = null
    this.displacement()?.setAttribute('scale', String(this.restScale))
  }

  private place(x: number, y: number) {
    this.pos = { x, y }
    this.el.style.transform = transform(x, y)
  }

  private settle() {
    this.animation = null
    this.samples = null
    cancelAnimationFrame(this.frame)
    this.displacement()?.setAttribute('scale', String(this.restScale))
  }

  /** 지금 화면상의 위치 · 속도(px/s) */
  private current(): { x: number; y: number; vx: number; vy: number } {
    const animation = this.animation
    // 일시정지(검증 도구가 시간을 고정한 경우 포함)도 "이동 중"이다 — 목표 위치로 순간 이동하지 않게
    if (!animation || animation.playState === 'finished' || animation.playState === 'idle') {
      return { x: this.pos.x, y: this.pos.y, vx: 0, vy: 0 }
    }
    const elapsed = Number(animation.currentTime ?? 0)
    if (this.samples) {
      const { value, velocity } = sampleAt(this.samples, elapsed)
      return {
        x: this.from.x + this.delta.x * value,
        y: this.from.y + this.delta.y * value,
        vx: this.delta.x * velocity,
        vy: this.delta.y * velocity,
      }
    }
    // ease: 행렬에서 위치만 읽는다
    const m = new DOMMatrixReadOnly(getComputedStyle(this.el).transform)
    return { x: m.m41, y: m.m42, vx: 0, vy: 0 }
  }

  /** 이동 중에만 굴절 강도를 속도에 맞춘다 */
  private followSpeed(distance: number) {
    const el = this.displacement()
    const samples = this.samples
    const animation = this.animation
    if (!el || !samples || !animation) return
    const tick = () => {
      if (this.animation !== animation || this.samples !== samples) return
      const { velocity } = sampleAt(samples, Number(animation.currentTime ?? 0))
      const bulge = Math.min(this.feel.maxBulge, Math.abs(velocity * distance) * BULGE_PER_PX)
      el.setAttribute('scale', Math.round(this.restScale + bulge).toString())
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }
}
