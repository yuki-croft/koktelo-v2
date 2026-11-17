import { contrastRatio, readVar } from './contrast'
import styles from './StyleGuide.module.css'
import { useRootAttributes } from './useRootAttributes'

const PAIRS: [string, string][] = [
  ['primary', 'on-primary'],
  ['primary-container', 'on-primary-container'],
  ['secondary', 'on-secondary'],
  ['secondary-container', 'on-secondary-container'],
  ['tertiary', 'on-tertiary'],
  ['tertiary-container', 'on-tertiary-container'],
  ['error', 'on-error'],
  ['error-container', 'on-error-container'],
  ['inverse-surface', 'inverse-on-surface'],
]

const SURFACES = [
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'surface-container-highest',
  'surface-dim',
  'surface-bright',
]

const ROLES = ['expert', 'community', 'official']
const GRAPHICS = [
  'rating',
  'flavor-sweet',
  'flavor-sour',
  'flavor-bitter',
  'flavor-strength',
  'flavor-fizz',
  'flavor-creamy',
  'flavor-fruity',
  'flavor-herbal',
]

function Ratio({ fg, bg, graphic = false }: { fg: string; bg: string; graphic?: boolean }) {
  const ratio = contrastRatio(readVar(fg), readVar(bg))
  if (ratio === null) return <span className={styles.ratio}>?</span>
  const pass = graphic ? ratio >= 3 : ratio >= 4.5
  const label = graphic
    ? pass
      ? '그래픽 AA'
      : '미달'
    : pass
      ? 'AA'
      : ratio >= 3
        ? '큰 글자만'
        : '미달'
  return (
    <span className={styles.ratio} data-pass={pass}>
      {ratio.toFixed(2)}:1 {label}
    </span>
  )
}

function Swatch({ bg, fg, name }: { bg: string; fg: string; name: string }) {
  return (
    <div className={styles.swatch} style={{ background: `var(${bg})`, color: `var(${fg})` }}>
      <span className={styles.swatchName}>{name}</span>
      <span className={styles.swatchHex}>{readVar(bg)}</span>
      <Ratio fg={fg} bg={bg} />
    </div>
  )
}

export function ColorSection() {
  useRootAttributes() // 테마 · 스킴이 바뀌면 다시 측정
  return (
    <section className={styles.section} aria-labelledby="sg-color">
      <h2 id="sg-color" className={styles.sectionTitle}>
        색 역할 <span className={styles.hint}>D-001 #1 · 대비는 현재 화면 값으로 실시간 계산</span>
      </h2>
      <div className={styles.swatchGrid}>
        {PAIRS.map(([bg, fg]) => (
          <Swatch key={bg} bg={`--md-sys-color-${bg}`} fg={`--md-sys-color-${fg}`} name={bg} />
        ))}
      </div>
      <div className={styles.swatchGrid}>
        {SURFACES.map((bg) => (
          <Swatch key={bg} bg={`--md-sys-color-${bg}`} fg="--md-sys-color-on-surface" name={bg} />
        ))}
      </div>

      <h3 className={styles.subTitle}>
        역할 색 <span className={styles.hint}>D-001 #2 · 배지는 아이콘 + 글자 필수</span>
      </h3>
      <div className={styles.swatchGrid}>
        {ROLES.flatMap((r) => [
          <Swatch key={r} bg={`--kt-color-${r}`} fg={`--kt-color-on-${r}`} name={r} />,
          <Swatch
            key={`${r}-c`}
            bg={`--kt-color-${r}-container`}
            fg={`--kt-color-on-${r}-container`}
            name={`${r}-container`}
          />,
        ])}
      </div>

      <h3 className={styles.subTitle}>
        그래픽 색 (표면 대비 3:1 기준){' '}
        <span className={styles.hint}>
          D-001 #3 잠정안 B — 맛 8색은 사용 보류, 비교용으로만 표시
        </span>
      </h3>
      <ul className={styles.graphicList}>
        {GRAPHICS.map((g) => (
          <li key={g} className={styles.graphicItem}>
            <span className={styles.graphicChip} style={{ background: `var(--kt-color-${g})` }} />
            <span className={styles.graphicName}>{g}</span>
            <Ratio fg={`--kt-color-${g}`} bg="--md-sys-color-surface" graphic />
          </li>
        ))}
      </ul>
    </section>
  )
}
