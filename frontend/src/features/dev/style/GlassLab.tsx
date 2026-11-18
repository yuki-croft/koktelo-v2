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
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Glass } from '../../../design-system/glass/Glass'
import { GlassLens } from '../../../design-system/glass/GlassLens'
import { GlassNav } from '../../../design-system/glass/GlassNav'
import { LENS_FEEL, type LensFeel } from '../../../design-system/glass/lensMotion'
import { useLensMotionMode, useLensMover } from '../../../design-system/glass/useLensMover'
import { useQuality } from '../../../design-system/quality/QualityContext'
import { useTheme } from '../../../design-system/theme/ThemeContext'
import { photo, photoName } from './photos'
import { scrollTargetFor, sectionAt } from './scrollSpy'
import { Segmented } from './Segmented'
import styles from './StyleGuide.module.css'
import { useFrameMeter } from './useFrameMeter'

/**
 * 글래스 실험대 — 실제 쓰일 조합을 장면별로 띄운다 (한 장면에 글래스 4개 이하, DESIGN_SYSTEM §9.3).
 * 사진: TheCocktailDB 공개 이미지 (/dev 전용, 실제 화면은 MSW 목 데이터 경유). 실패하면 토큰 그라데이션이 보인다.
 */

type Scene = 'motion' | 'detail' | 'tabs' | 'home' | 'list' | 'sheet' | 'hero'

type FeelName = keyof typeof LENS_FEEL

/** D-006 #3 렌즈 강도 비교 — A가 잠정 기본 (GPT M-2 후보, 사용자 2026-11-18 "일단 GPT 의견대로") */
const FEELS = [
  { value: 'calm', label: 'A 늘어남 18% · 굴절 최대 20 (잠정)' },
  { value: 'vivid', label: 'B 늘어남 28% · 굴절 최대 24' },
] as const satisfies readonly { value: FeelName; label: string }[]

/** D-004 남은 비교 — 승자가 정해지면 지운다 (Glass.module.css의 data-glass-trial 규칙과 짝) */
type DockEdge = 'current' | 'soft'
type SheetMaterial = 'blur-32' | 'blur-12' | 'solid'
const DOCK_EDGES = [
  { value: 'current', label: '현재 (베벨 · 뜬 그림자)' },
  { value: 'soft', label: '약하게 (윗선만 · 가까운 그림자)' },
] as const satisfies readonly { value: DockEdge; label: string }[]
const SHEET_MATERIALS = [
  { value: 'blur-32', label: 'Dense 80% · 블러 32px (현재)' },
  { value: 'blur-12', label: 'Dense 80% · 블러 12px' },
  { value: 'solid', label: 'Solid (불투명)' },
] as const satisfies readonly { value: SheetMaterial; label: string }[]

const SCENES: { value: Scene; label: string }[] = [
  { value: 'motion', label: '모션 · 내비 렌즈 + 스위치 손잡이' },
  { value: 'detail', label: '상세 · 사진 위 아이콘 + 주 행동' },
  { value: 'tabs', label: 'D-009 제안 · 상세 고정 탭 렌즈 (스크롤)' },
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
function Dock({ initial, feel }: { initial: number; feel?: LensFeel }) {
  const [active, setActive] = useState(initial)
  return (
    <GlassNav activeKey={active} feel={feel} className={styles.dock} aria-label="예시 내비게이션">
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
 * GlassLens + useLensMover로 만든다. 여기서는 화면 테마를 바꾸지 않고 손잡이 움직임만 본다.
 */
const THUMB = 52
const THUMB_OVERFLOW = 4

function SwitchDemo({ feel }: { feel?: LensFeel }) {
  const [dark, setDark] = useState(false)
  const track = useRef<HTMLButtonElement>(null)
  const [thumb, setThumb] = useState<HTMLSpanElement | null>(null)
  const displacement = useRef<SVGFEDisplacementMapElement>(null)
  // 언마운트 · 느낌 변경 시 진행 중인 애니메이션 정리는 훅이 맡는다 (GPT D-006 M-2 #4)
  const mover = useLensMover(thumb, displacement, feel)
  const mode = useLensMotionMode()

  useLayoutEffect(() => {
    if (!track.current || !mover) return
    const width = track.current.clientWidth
    mover.moveTo(
      {
        x: dark ? width - THUMB + THUMB_OVERFLOW : -THUMB_OVERFLOW,
        y: -THUMB_OVERFLOW,
        width: THUMB,
        height: THUMB,
      },
      mode,
    )
  }, [dark, mode, mover])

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

function MotionScene({ feel }: { feel: LensFeel }) {
  return (
    <>
      <Photo index={3} className={styles.sceneImage} />
      <div className={styles.switchStage}>
        <SwitchDemo feel={feel} />
      </div>
      <Dock initial={0} feel={feel} />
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

const DETAIL_TABS = [
  { id: 'ingredients', label: '재료' },
  { id: 'method', label: '만드는 법' },
  { id: 'flavor', label: '맛' },
  { id: 'reviews', label: '리뷰' },
] as const

/** 기준선 = 캡슐 아래 + 이 여백 (제목이 캡슐에 붙지 않게) */
const SECTION_GAP = 16

/**
 * D-009 제안 (토론 중) — 상세의 섹션 탭이 스크롤하면 위에 붙어 떠 있는 유리 캡슐이 된다.
 * 바깥은 독과 같은 dock 재질, 선택 표시는 같은 렌즈(GlassNav) — 앱 안의 두 번째 "렌즈 언어".
 * 탭이 붙을 때쯤 사진 위 아이콘(control)은 이미 화면 밖이라 굴절은 동시에 최대 2개(control + 렌즈).
 */
function DetailTabsScene({ feel }: { feel: LensFeel }) {
  const [active, setActive] = useState(0)
  const scroller = useRef<HTMLDivElement>(null)
  const capsule = useRef<HTMLElement | null>(null)
  const frame = useRef(0)
  /**
   * 탭으로 이동하는 동안은 고른 섹션을 유지한다 — 지나가는 섹션으로 렌즈가 흔들리지 않게.
   * 스크롤이 멈추면 풀리고(도착 위치는 고른 섹션의 제목이 기준선에 맞은 자리라 판정도 같다),
   * 사용자가 휠 · 터치 · 키로 끼어들면 바로 풀어 손 스크롤을 따른다.
   */
  const jumping = useRef(false)
  const settle = useRef(0)

  function release() {
    jumping.current = false
    window.clearTimeout(settle.current)
  }

  function headings() {
    return DETAIL_TABS.map((t) =>
      scroller.current?.querySelector<HTMLElement>(`[data-section="${t.id}"] > h3`),
    )
  }

  /** 기준선: 스크롤 영역 위에서 고정 캡슐 아래 + 여백까지 (탭 이동 · 추적 공통) */
  function anchorLine() {
    const nav = capsule.current
    if (!nav) return 0
    return (parseFloat(getComputedStyle(nav).top) || 0) + nav.offsetHeight + SECTION_GAP
  }

  function track() {
    const root = scroller.current
    if (!root) return
    const rootTop = root.getBoundingClientRect().top
    const tops = headings().map((h) => (h ? h.getBoundingClientRect().top - rootTop : Infinity))
    const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 2
    setActive(sectionAt(tops, anchorLine(), atEnd))
  }

  function onScroll() {
    if (jumping.current) {
      window.clearTimeout(settle.current)
      settle.current = window.setTimeout(release, 120)
      return
    }
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(track)
  }

  // 글자 크기 · 회전 등으로 배치가 바뀌면 다시 판정 (탭 이동 중에는 고른 섹션 유지)
  useEffect(() => {
    const root = scroller.current
    if (!root) return
    const observer = new ResizeObserver(() => {
      if (!jumping.current) track()
    })
    observer.observe(root)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame.current)
      window.clearTimeout(settle.current)
    }
    // track은 ref만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function go(i: number) {
    const root = scroller.current
    const heading = headings()[i]
    if (!root || !heading) return
    setActive(i)
    const top = scrollTargetFor(
      heading.offsetTop,
      anchorLine(),
      root.scrollHeight - root.clientHeight,
    )
    if (Math.abs(root.scrollTop - top) < 1) {
      release()
      return
    }
    jumping.current = true
    // 스크롤이 시작되지 않는 환경(숨은 탭 등)에서도 묶이지 않게 — 첫 스크롤 이벤트가 오면 120ms 대기로 바뀐다
    window.clearTimeout(settle.current)
    settle.current = window.setTimeout(release, 600)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    root.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div
      ref={scroller}
      className={styles.tabScroller}
      onScroll={onScroll}
      onWheel={release}
      onTouchStart={release}
      onKeyDown={release}
    >
      <div className={styles.tabHero}>
        <Photo index={1} className={styles.tabHeroImage} />
        <Glass
          as="button"
          type="button"
          variant="control"
          className={`${styles.iconChip} ${styles.tabBack}`}
          aria-label="뒤로"
        >
          <ChevronLeft aria-hidden size={22} />
        </Glass>
      </div>
      <div className={styles.tabTitle}>
        <span className="kt-type-display-small">마가리타</span>
        <span className={styles.tabTitleEn}>Margarita</span>
      </div>
      <GlassNav
        ref={capsule}
        activeKey={active}
        feel={feel}
        className={styles.tabCapsule}
        aria-label="상세 섹션"
      >
        {DETAIL_TABS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            className={styles.tabItem}
            aria-current={i === active ? 'true' : undefined}
            onClick={() => go(i)}
          >
            {t.label}
          </button>
        ))}
      </GlassNav>
      <section data-section="ingredients" className={styles.tabSection}>
        <h3 className="kt-type-title-large">재료 · 1잔</h3>
        <ul className={styles.specimenIngredients}>
          {[
            ['블랑코 데킬라', '50ml'],
            ['라임즙', '25ml'],
            ['오렌지 리큐어', '20ml'],
            ['소금', '잔 테두리 반만'],
          ].map(([n, a]) => (
            <li key={n}>
              <span className="kt-type-body-large">{n}</span>
              <span className={styles.specimenAmount}>{a}</span>
            </li>
          ))}
        </ul>
      </section>
      <section data-section="method" className={styles.tabSection}>
        <h3 className="kt-type-title-large">만드는 법</h3>
        <p className="kt-type-body-large">
          잔 테두리 절반에만 라임을 바르고 소금을 묻힙니다. 셰이커에 얼음과 재료를 넣고 10초쯤 세게
          흔든 뒤, 차갑게 식힌 잔에 걸러 따르세요. 소금이 없는 쪽으로 마시면 단맛과 산미가 먼저,
          소금 쪽으로 마시면 짠맛이 라임을 끌어올립니다.
        </p>
      </section>
      <section data-section="flavor" className={styles.tabSection}>
        <h3 className="kt-type-title-large">맛</h3>
        <p className="kt-type-body-large">
          산미가 가장 앞에 서고 단맛은 뒤에서 받칩니다. 쓴맛은 거의 없고 도수는 중간 정도예요.
        </p>
      </section>
      <section data-section="reviews" className={styles.tabSection}>
        <h3 className="kt-type-title-large">리뷰</h3>
        <div className={styles.tabReviewPhotos}>
          {[2, 4, 5].map((p) => (
            <Photo key={p} index={p} className={styles.tabReviewImage} />
          ))}
        </div>
        <p className="kt-type-body-medium">
          소금을 반만 두르니 한 잔으로 두 가지 맛을 볼 수 있어서 좋았어요. 라임은 꼭 생과일로.
        </p>
      </section>
    </div>
  )
}

function HomeScene({ feel }: { feel: LensFeel }) {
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
            <span className={styles.listCardTitle}>{photoName(p)}</span>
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
      <Dock initial={0} feel={feel} />
    </>
  )
}

function ListScene({ feel }: { feel: LensFeel }) {
  return (
    <>
      <div className={styles.scrollContent}>
        {[0, 1, 2, 3, 4, 5, 0, 1, 2, 3].map((p, i) => (
          <div key={i} className={styles.listCard}>
            <Photo index={p} className={styles.listCardImage} />
            <span className={styles.listCardTitle}>{photoName(p)}</span>
          </div>
        ))}
      </div>
      <Glass as="header" variant="bar" className={styles.topBar}>
        <span className="kt-type-title-large">도감</span>
        <Share2 aria-hidden size={20} />
      </Glass>
      <Dock initial={1} feel={feel} />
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
  const [feelName, setFeelName] = useState<FeelName>('calm')
  const feel = LENS_FEEL[feelName]
  const [dockEdge, setDockEdge] = useState<DockEdge>('current')
  const [sheet, setSheet] = useState<SheetMaterial>('blur-32')
  const trial =
    [dockEdge === 'soft' && 'dock-soft', sheet !== 'blur-32' && `sheet-${sheet}`]
      .filter(Boolean)
      .join(' ') || undefined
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
      <div className={styles.controlsRow}>
        <Segmented
          legend="D-006 #3 렌즈 강도"
          hint="내비 · 스위치"
          options={FEELS}
          value={feelName}
          onChange={setFeelName}
        />
        <Segmented
          legend="D-004 독 가장자리"
          hint="틴트 · 크기 같음"
          options={DOCK_EDGES}
          value={dockEdge}
          onChange={setDockEdge}
        />
        <Segmented
          legend="D-004 시트 재질"
          hint="시트 장면"
          options={SHEET_MATERIALS}
          value={sheet}
          onChange={setSheet}
        />
      </div>

      <div
        ref={sceneRef}
        className={styles.scene}
        data-scene={scene}
        data-feel={feelName}
        data-glass-trial={trial}
        data-animate={meter.running}
      >
        {scene === 'motion' && <MotionScene feel={feel} />}
        {scene === 'detail' && <DetailScene />}
        {scene === 'tabs' && <DetailTabsScene feel={feel} />}
        {scene === 'home' && <HomeScene feel={feel} />}
        {scene === 'list' && <ListScene feel={feel} />}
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
            E12 · {quality} · {theme} · {scheme} · 장면 {scene} · 렌즈 {feelName} · 비교{' '}
            {trial ?? '없음'} · 글래스 {census.glass} · 굴절 {census.refract} · 평균{' '}
            {meter.result.avgMs.toFixed(1)}ms · p95 {meter.result.p95Ms.toFixed(1)}ms ·{' '}
            {meter.result.fps.toFixed(0)}fps · {meter.result.frames}프레임 · 창{' '}
            {meter.result.viewport} ·{' '}
            {meter.result.focused ? '초점 유지 O' : '초점 이탈 X(스로틀링 가능 — 무효)'} · {ua}
          </output>
        )}
      </div>
    </section>
  )
}
