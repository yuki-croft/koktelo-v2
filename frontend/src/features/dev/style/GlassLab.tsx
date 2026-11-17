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
} from 'lucide-react'
import { useId, useState } from 'react'
import { Glass } from '../../../design-system/glass/Glass'
import { useQuality } from '../../../design-system/quality/QualityContext'
import { useTheme } from '../../../design-system/theme/ThemeContext'
import styles from './StyleGuide.module.css'
import { useFrameMeter } from './useFrameMeter'

/**
 * 글래스 실험대 — 실제 쓰일 조합을 장면별로 띄운다 (한 장면에 글래스 4개 이하, §9.2).
 * 사진: TheCocktailDB 공개 이미지 (/dev 전용, 실제 화면은 MSW 목 데이터 경유). 실패하면 토큰 그라데이션이 보인다.
 */
const PHOTOS = [
  'https://www.thecocktaildb.com/images/media/drink/metwgh1606770327.jpg',
  'https://www.thecocktaildb.com/images/media/drink/5noda61589575158.jpg',
  'https://www.thecocktaildb.com/images/media/drink/qgdu971561574065.jpg',
  'https://www.thecocktaildb.com/images/media/drink/vrwquq1478252802.jpg',
  'https://www.thecocktaildb.com/images/media/drink/upgsue1668419912.jpg',
  'https://www.thecocktaildb.com/images/media/drink/xxyywq1454511117.jpg',
]

type Scene = 'detail' | 'list' | 'sheet' | 'hero'

const SCENES: { value: Scene; label: string }[] = [
  { value: 'detail', label: '상세 히어로 (칩 · FAB)' },
  { value: 'list', label: '목록 스크롤 (앱 바 · 하단 내비)' },
  { value: 'sheet', label: '바텀 시트' },
  { value: 'hero', label: '홈 히어로 카드 (A 비교 전용)' },
]

function Photo({ index, className }: { index: number; className?: string }) {
  return (
    <img
      className={className}
      src={PHOTOS[index % PHOTOS.length]}
      alt=""
      loading="lazy"
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden'
      }}
    />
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
          variant="chip"
          className={styles.iconChip}
          aria-label="뒤로"
        >
          <ChevronLeft aria-hidden size={20} />
        </Glass>
        <Glass
          as="button"
          type="button"
          variant="chip"
          className={styles.iconChip}
          aria-label="즐겨찾기"
        >
          <Heart aria-hidden size={20} />
        </Glass>
      </div>
      <Glass variant="chip" className={styles.ratingChip}>
        <Star aria-hidden size={16} className={styles.ratingStar} />
        <span>4.6</span>
        <span className={styles.chipDivider} aria-hidden />
        <span>전문가 4.8</span>
      </Glass>
      <Glass as="button" type="button" variant="fab" className={styles.extendedFab}>
        <Sparkles aria-hidden size={20} />
        <span>비슷한 칵테일 추천</span>
      </Glass>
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
      <Glass as="nav" variant="bar" className={styles.bottomNav} aria-label="예시 내비게이션">
        {[
          [Home, '홈'],
          [BookOpen, '도감'],
          [Sparkles, '추천'],
          [Users, '커뮤니티'],
          [User, '내 정보'],
        ].map(([Icon, label], i) => {
          const I = Icon as typeof Home
          return (
            <span key={String(label)} className={styles.navItem} data-active={i === 1}>
              <I aria-hidden size={22} />
              <span className="kt-type-label-medium">{String(label)}</span>
            </span>
          )
        })}
      </Glass>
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
  const [scene, setScene] = useState<Scene>('detail')
  const meter = useFrameMeter()
  const { quality } = useQuality()
  const { theme } = useTheme()
  const name = useId()

  const scheme = document.documentElement.dataset.scheme ?? 'fidelity'
  const ua =
    navigator.userAgent.match(/(Edg|Chrome|Firefox|Version)\/[\d.]+/)?.[0] ?? '브라우저 미확인'

  return (
    <section className={styles.section} aria-labelledby="sg-glass">
      <h2 id="sg-glass" className={styles.sectionTitle}>
        리퀴드 글래스 <span className={styles.hint}>D-001 #7 · 품질 모드를 바꿔 가며 비교</span>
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

      <div className={styles.scene} data-scene={scene} data-animate={meter.running}>
        {scene === 'detail' && <DetailScene />}
        {scene === 'list' && <ListScene />}
        {scene === 'sheet' && <SheetScene />}
        {scene === 'hero' && <HeroScene />}
      </div>

      <div className={styles.meterRow}>
        <button
          type="button"
          className={styles.meterButton}
          onClick={meter.start}
          disabled={meter.running}
        >
          {meter.running ? '측정 중… (5초)' : '프레임 시간 측정 (5초, 배경을 움직이며)'}
        </button>
        {meter.result && (
          <output className={styles.meterResult}>
            E12 · {quality} · {theme} · {scheme} · 장면 {scene} · 평균{' '}
            {meter.result.avgMs.toFixed(1)}ms · p95 {meter.result.p95Ms.toFixed(1)}ms ·{' '}
            {meter.result.fps.toFixed(0)}fps · {meter.result.frames}프레임 · 창{' '}
            {meter.result.viewport} ·{' '}
            {meter.result.focused ? '초점 O' : '초점 X(스로틀링 가능 — 무효)'} · {ua}
          </output>
        )}
      </div>
    </section>
  )
}
