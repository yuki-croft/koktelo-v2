import {
  Heart,
  Home,
  BookOpen,
  Sparkles,
  Users,
  User,
  Star,
  ChevronLeft,
  Share2,
  Sun,
  Moon,
} from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Glass } from '../../../design-system/glass/Glass'
import { GlassLens } from '../../../design-system/glass/GlassLens'
import { GlassNav } from '../../../design-system/glass/GlassNav'
import { LensMover, type LensMotionMode } from '../../../design-system/glass/lensMotion'
import { LENS_OPTICS } from '../../../design-system/glass/refraction'
import { REDUCED_MOTION } from '../../../design-system/quality/detect'
import { useQuality } from '../../../design-system/quality/QualityContext'
import { useMediaQuery } from '../../../design-system/theme/useMediaQuery'
import { useTheme } from '../../../design-system/theme/ThemeContext'
import { photo } from './photos'
import styles from './StyleGuide.module.css'
import { useFrameMeter } from './useFrameMeter'

/**
 * 글래스 실험대 — 실제 쓰일 조합을 장면별로 띄운다 (한 장면에 글래스 4개 이하, DESIGN_SYSTEM §9.3).
 * 사진: TheCocktailDB 공개 이미지 (/dev 전용, 실제 화면은 MSW 목 데이터 경유). 실패하면 토큰 그라데이션이 보인다.
 */

type Scene = 'motion' | 'detail' | 'home' | 'list' | 'sheet' | 'hero'

const SCENES: { value: Scene; label: string }[] = [
  { value: 'motion', label: '모션 · 내비 렌즈 + 스위치 손잡이' },
  { value: 'detail', label: '상세 · 사진 위 아이콘 + 주 행동' },
  { value: 'home', label: '홈 · 앱 바 + 독 + 주 행동' },
  { value: 'list', label: '도감 목록 · 앱 바 + 독' },
  { value: 'sheet', label: '시트 · 거의 불투명한 서리' },
  { value: 'hero', label: '히어로 카드 (A 비교 전용)' },
]

function Photo({ index, className }: { index: number; className?: string }) {
  return (
    <img
      className={className}
      src={photo(index)}
      alt=""
      loading="lazy"
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden'
      }}
    />
  )
}

const NAV_ITEMS = [
  [Home, '홈'],
  [BookOpen, '도감'],
  [Sparkles, '추천'],
  [Users, '커뮤니티'],
  [User, '내 정보'],
] as const

/**
 * 독(하단 내비 캡슐) — GlassNav: 선택 항목을 따라 움직이는 렌즈 (D-005 Alidoost 필수 사례 · D-006 잠정).
 * 눌러서 렌즈 이동을 본다. 실제 앱 셸에서는 NavLink가 aria-current를 붙인다.
 */
function Dock({ initial }: { initial: number }) {
  const [active, setActive] = useState(initial)
  return (
    <GlassNav activeKey={active} className={styles.dock} aria-label="예시 내비게이션">
      {NAV_ITEMS.map(([Icon, label], i) => (
        <button
          key={label}
          type="button"
          className={styles.navItem}
          aria-current={i === active ? 'page' : undefined}
          onClick={() => setActive(i)}
        >
          <Icon aria-hidden size={22} />
          <span className="kt-type-label-medium">{label}</span>
        </button>
      ))}
    </GlassNav>
  )
}

/**
 * 테마 스위치 손잡이 시연 (D-005 Switch 필수 사례) — 실제 Switch 컴포넌트는 GPT가 design-system/components/에서
 * GlassLens + LensMover로 만든다. 여기서는 화면 테마를 바꾸지 않고 손잡이 움직임만 본다.
 */
const THUMB = 52
const THUMB_OVERFLOW = 4

function SwitchDemo() {
  const [dark, setDark] = useState(false)
  const { quality } = useQuality()
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const track = useRef<HTMLButtonElement>(null)
  const [thumb, setThumb] = useState<HTMLSpanElement | null>(null)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  const mover = useRef<LensMover | null>(null)
  const mode: LensMotionMode =
    reducedMotion || quality === 'lite' ? 'instant' : quality === 'standard' ? 'ease' : 'spring'

  useLayoutEffect(() => {
    if (!track.current || !thumb) return
    if (mover.current?.el !== thumb) {
      mover.current?.stop()
      mover.current = new LensMover(thumb, () => displacement.current, LENS_OPTICS.scale)
    }
    const width = track.current.clientWidth
    mover.current.moveTo(
      {
        x: dark ? width - THUMB + THUMB_OVERFLOW : -THUMB_OVERFLOW,
        y: -THUMB_OVERFLOW,
        width: THUMB,
        height: THUMB,
      },
      mode,
    )
  }, [dark, mode, thumb])

  return (
    <button
      ref={track}
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="다크 테마"
      className={styles.switchTrack}
      onClick={() => setDark((d) => !d)}
    >
      <Sun aria-hidden size={22} className={styles.switchIcon} />
      <span className={styles.switchLabel}>{dark ? '다크' : '라이트'}</span>
      <Moon aria-hidden size={20} className={styles.switchIcon} />
      <GlassLens ref={setThumb} displacementRef={displacement} />
    </button>
  )
}

function MotionScene() {
  return (
    <>
      <Photo index={3} className={styles.sceneImage} />
      <div className={styles.switchStage}>
        <SwitchDemo />
      </div>
      <Dock initial={0} />
    </>
  )
}

function DetailScene() {
  return (
    <>
      <Photo index={0} className={styles.sceneImage} />
      <div className={styles.sceneTopRow}>
        <Glass
          as="button"
          type="button"
          variant="control"
          className={styles.iconChip}
          aria-label="뒤로"
        >
          <ChevronLeft aria-hidden size={22} />
        </Glass>
        <Glass
          as="button"
          type="button"
          variant="control"
          className={styles.iconChip}
          aria-label="즐겨찾기"
        >
          <Heart aria-hidden size={20} />
        </Glass>
      </div>
      {/* 읽는 정보는 글래스가 아니라 불투명 배지 (D-004 · HIG: 콘텐츠 계층) */}
      <div className={styles.ratingChip}>
        <Star aria-hidden size={16} className={styles.ratingStar} />
        <span>4.6</span>
        <span className={styles.chipDivider} aria-hidden />
        <span>전문가 4.8</span>
      </div>
      <Glass as="button" type="button" variant="action" className={styles.extendedFab}>
        <Sparkles aria-hidden size={20} />
        <span>비슷한 칵테일 추천</span>
      </Glass>
    </>
  )
}

function HomeScene() {
  return (
    <>
      <div className={styles.scrollContent}>
        <div className={styles.homeFeature}>
          <Photo index={1} className={styles.homeFeatureImage} />
          <div className={styles.homeFeatureText}>
            <span className="kt-type-label-large">오늘의 칵테일 · 11월 17일</span>
            <span className="kt-type-headline-small">마가리타</span>
          </div>
        </div>
        {[2, 3, 4, 5, 0, 1, 2, 3].map((p, i) => (
          <div key={i} className={styles.listCard}>
            <Photo index={p} className={styles.listCardImage} />
            <span className={styles.listCardTitle}>추천 {i + 1}</span>
          </div>
        ))}
      </div>
      <Glass as="header" variant="bar" className={styles.topBar}>
        <span className="kt-type-title-large">콕텔로</span>
        <Share2 aria-hidden size={20} />
      </Glass>
      <Glass as="button" type="button" variant="action" className={styles.fabAboveDock}>
        <Sparkles aria-hidden size={22} />
        <span className="kt-visually-hidden">추천 받기</span>
      </Glass>
      <Dock initial={0} />
    </>
  )
}

function ListScene() {
  return (
    <>
      <div className={styles.scrollContent}>
        {[0, 1, 2, 3, 4, 5, 0, 1, 2, 3].map((p, i) => (
          <div key={i} className={styles.listCard}>
            <Photo index={p} className={styles.listCardImage} />
            <span className={styles.listCardTitle}>칵테일 {i + 1}</span>
          </div>
        ))}
      </div>
      <Glass as="header" variant="bar" className={styles.topBar}>
        <span className="kt-type-title-large">도감</span>
        <Share2 aria-hidden size={20} />
      </Glass>
      <Dock initial={1} />
    </>
  )
}

function SheetScene() {
  return (
    <>
      <Photo index={2} className={styles.sceneImage} />
      <div className={styles.scrim} />
      <Glass variant="sheet" className={styles.sheet} role="dialog" aria-label="예시 시트">
        <span className={styles.sheetHandle} aria-hidden />
        <p className="kt-type-title-large">내 바에 재료 추가</p>
        <p className="kt-type-body-medium">
          가지고 있는 재료를 고르면 지금 만들 수 있는 칵테일을 알려 드려요. 글래스 위 본문 글자의
          대비를 밝은 사진 위에서 확인하는 용도입니다.
        </p>
      </Glass>
    </>
  )
}

function HeroScene() {
  return (
    <>
      <Photo index={1} className={styles.sceneImage} />
      <Glass variant="hero" className={styles.heroCard}>
        <span className="kt-type-label-large">오늘의 칵테일 · 11월 17일</span>
        <span className="kt-type-headline-medium">마가리타</span>
        <span className="kt-type-body-medium">데킬라 · 라임 · 오렌지 리큐어</span>
      </Glass>
    </>
  )
}

export function GlassLab() {
  const [scene, setScene] = useState<Scene>('motion')
  const meter = useFrameMeter()
  const { quality } = useQuality()
  const { theme } = useTheme()
  const name = useId()
  const sceneRef = useRef<HTMLDivElement>(null)
  // 측정 시작 시점의 글래스 · 굴절 개수 — 결과 줄만 보고도 어떤 구성이었는지 알 수 있게
  const [census, setCensus] = useState({ glass: 0, refract: 0 })

  function startMeter() {
    const root = sceneRef.current
    setCensus({
      glass: root?.querySelectorAll('[data-variant]').length ?? 0,
      refract: root?.querySelectorAll('[data-refract]').length ?? 0,
    })
    meter.start()
  }

  const scheme = document.documentElement.dataset.scheme ?? 'fidelity'
  const ua =
    navigator.userAgent.match(/(Edg|Chrome|Firefox|Version)\/[\d.]+/)?.[0] ?? '브라우저 미확인'

  return (
    <section className={styles.section} aria-labelledby="sg-glass">
      <h2 id="sg-glass" className={styles.sectionTitle}>
        리퀴드 글래스{' '}
        <span className={styles.hint}>
          D-001 #7 · D-004 구역별 재질 · 품질 모드를 바꿔 가며 비교
        </span>
      </h2>
      <fieldset className={styles.segmented}>
        <legend className={styles.segmentedLegend}>장면</legend>
        <div className={styles.segmentedTrack}>
          {SCENES.map((s) => (
            <label key={s.value} className={styles.segment}>
              <input
                type="radio"
                name={name}
                checked={scene === s.value}
                onChange={() => setScene(s.value)}
              />
              <span>{s.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div ref={sceneRef} className={styles.scene} data-scene={scene} data-animate={meter.running}>
        {scene === 'motion' && <MotionScene />}
        {scene === 'detail' && <DetailScene />}
        {scene === 'home' && <HomeScene />}
        {scene === 'list' && <ListScene />}
        {scene === 'sheet' && <SheetScene />}
        {scene === 'hero' && <HeroScene />}
      </div>

      <div className={styles.meterRow}>
        <button
          type="button"
          className={styles.meterButton}
          onClick={startMeter}
          disabled={meter.running}
        >
          {meter.running ? '측정 중… (5초)' : '프레임 시간 측정 (5초, 배경을 움직이며)'}
        </button>
        {meter.result && (
          <output className={styles.meterResult}>
            E12 · {quality} · {theme} · {scheme} · 장면 {scene} · 글래스 {census.glass} · 굴절{' '}
            {census.refract} · 평균 {meter.result.avgMs.toFixed(1)}ms · p95{' '}
            {meter.result.p95Ms.toFixed(1)}ms · {meter.result.fps.toFixed(0)}fps ·{' '}
            {meter.result.frames}프레임 · 창 {meter.result.viewport} ·{' '}
            {meter.result.focused ? '초점 유지 O' : '초점 이탈 X(스로틀링 가능 — 무효)'} · {ua}
          </output>
        )}
      </div>
    </section>
  )
}
