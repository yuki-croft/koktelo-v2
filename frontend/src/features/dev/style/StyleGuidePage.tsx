import { useEffect } from 'react'
import { ColorSection } from './ColorSection'
import { Controls } from './Controls'
import { GlassLab } from './GlassLab'
import styles from './StyleGuide.module.css'
import { ShapeElevationSection, TypeSection } from './TypeShapeSection'

/**
 * /dev/style — 디자인 토큰 확인 + D-001 토론의 시안 비교(근거4 E13) · 측정(근거2 E12) 도구.
 * 글꼴 · 한글 보정 · 모서리 비교는 이 화면을 떠나면 원래대로 돌린다 (스킴만 저장).
 */
export default function StyleGuidePage() {
  useEffect(
    () => () => {
      for (const attr of ['data-font', 'data-typeset', 'data-shape']) {
        document.documentElement.removeAttribute(attr)
      }
    },
    [],
  )

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <h1 className="kt-type-headline-large">스타일 가이드</h1>
        <p className={styles.lead}>
          값은 전부 D-001 토론의 <strong>잠정안</strong>입니다. 아래 스위치로 후보를 바꿔 비교하고,
          대비 · 프레임 시간은 이 화면에서 바로 측정합니다.
        </p>
      </header>
      <Controls />
      <GlassLab />
      <ColorSection />
      <TypeSection />
      <ShapeElevationSection />
    </div>
  )
}
