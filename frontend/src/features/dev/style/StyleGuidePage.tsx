import { useEffect } from 'react'
import { useSearchParams } from 'react-router'
import { ArtLab } from './ArtLab'
import { ColorSection } from './ColorSection'
import { Controls } from './Controls'
import { ElementsLab } from './ElementsLab'
import { GlassLab } from './GlassLab'
import { ReferenceLab } from './ReferenceLab'
import styles from './StyleGuide.module.css'
import { SpecimenSection } from './SpecimenSection'
import { ShapeElevationSection, TypeSection } from './TypeShapeSection'

/**
 * /dev/style — 디자인 토큰 확인 + D-001 토론의 시안 비교(근거4 E13) · 측정(근거2 E12) 도구.
 * 글꼴 · 한글 보정 · 모서리 비교는 이 화면을 떠나면 원래대로 돌린다 (스킴만 저장).
 * `?only=art`: D-012 현대미술 후보만 — 사용자 평가용.
 * `?only=specimen`: 표본만 — 화면 하나 분량의 글꼴 전송량 측정 · 촬영용 (D-001 #4 조건).
 */
export default function StyleGuidePage() {
  const [params] = useSearchParams()
  const only = params.get('only')
  useEffect(
    () => () => {
      for (const attr of [
        'data-font',
        'data-typeset',
        'data-shape',
        'data-card',
        'data-group',
        'data-surface',
        'data-refine',
      ]) {
        document.documentElement.removeAttribute(attr)
      }
    },
    [],
  )

  if (only === 'art') {
    return (
      <div className={styles.page}>
        <ArtLab />
      </div>
    )
  }

  if (only === 'specimen') {
    return (
      <div className={styles.page}>
        <SpecimenSection />
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <h1 className="kt-type-headline-large">스타일 가이드</h1>
        <p className={styles.lead}>
          색 · 글꼴 · 줄바꿈 · 모서리는 D-001 <strong>확정값</strong>, 글래스 재질 · 모션은 D-004 ·
          D-006 <strong>잠정안</strong>입니다. 아래 스위치로 후보를 바꿔 비교하고, 대비 · 프레임
          시간은 이 화면에서 바로 측정합니다.
        </p>
      </header>
      <Controls />
      <GlassLab />
      <ElementsLab />
      <ReferenceLab />
      <ArtLab />
      <ColorSection />
      <SpecimenSection />
      <TypeSection />
      <ShapeElevationSection />
    </div>
  )
}
