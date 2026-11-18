import styles from './StyleGuide.module.css'

const SCALE = [
  'display-large',
  'display-medium',
  'display-small',
  'headline-large',
  'headline-medium',
  'headline-small',
  'title-large',
  'title-medium',
  'title-small',
  'body-large',
  'body-medium',
  'body-small',
  'label-large',
  'label-medium',
  'label-small',
] as const

const SAMPLE: Record<string, string> = {
  display: '오늘의 칵테일',
  headline: '라임 향이 살아 있는 모히토',
  title: '화이트 럼 · 민트 · 라임 · 소다',
  body: '민트 잎과 설탕을 가볍게 으깬 뒤 라임즙과 화이트 럼 1½ oz를 넣고, 잔을 얼음으로 채운 다음 소다로 마무리합니다. 상쾌한 여름 저녁에 잘 어울립니다.',
  label: '전문가 검증 · 4.7',
}

const CORNERS = ['extra-small', 'small', 'medium', 'large', 'extra-large', 'full'] as const

export function TypeSection() {
  return (
    <section className={styles.section} aria-labelledby="sg-type">
      <h2 id="sg-type" className={styles.sectionTitle}>
        타이포그래피 <span className={styles.hint}>D-001 #4 · #5</span>
      </h2>
      <div className={styles.typeList}>
        {SCALE.map((role) => (
          <div key={role} className={styles.typeRow}>
            <span className={styles.typeName}>{role}</span>
            <p className={`kt-type-${role}`}>{SAMPLE[role.split('-')[0] ?? 'body']}</p>
          </div>
        ))}
      </div>

      <h3 className={styles.subTitle}>
        compact 폭(360px)에서 display-large{' '}
        <span className={styles.hint}>
          D-001 E19 — 한 줄 6자가 한계라 가변 길이 글에는 쓰지 않는다
        </span>
      </h3>
      <div className={styles.compactFrame}>
        <p className="kt-type-display-large">오늘의 칵테일</p>
        <p className="kt-type-display-small">오늘의 칵테일</p>
      </div>
    </section>
  )
}

export function ShapeElevationSection() {
  return (
    <section className={styles.section} aria-labelledby="sg-shape">
      <h2 id="sg-shape" className={styles.sectionTitle}>
        모양 · 고도 <span className={styles.hint}>D-001 #6</span>
      </h2>
      <div className={styles.shapeRow}>
        {CORNERS.map((c) => (
          <div
            key={c}
            className={styles.shapeBox}
            style={{ borderRadius: `var(--md-sys-shape-corner-${c})` }}
          >
            {c}
          </div>
        ))}
      </div>
      <div className={styles.shapeRow}>
        {[0, 1, 2, 3, 4, 5].map((level) => (
          <div
            key={level}
            className={styles.elevationBox}
            style={{ boxShadow: `var(--md-sys-elevation-level${level})` }}
          >
            level {level}
          </div>
        ))}
      </div>
    </section>
  )
}
