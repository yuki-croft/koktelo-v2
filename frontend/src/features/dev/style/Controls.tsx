import { useState } from 'react'
import type { QualityPref, ThemePref } from '../../../shared/api'
import { useQuality } from '../../../design-system/quality/QualityContext'
import { useTheme } from '../../../design-system/theme/ThemeContext'
import { readStorage, STORAGE_KEYS, writeStorage } from '../../../design-system/theme/storage'
import { Segmented, type Option } from './Segmented'
import styles from './StyleGuide.module.css'

/** <html data-*> 비교 속성. scheme만 저장(다른 화면에서도 비교), 나머지는 이 화면에서만 */
function useRootAttr<T extends string>(attr: string, fallback: T, persistKey?: string) {
  const [value, setValue] = useState<T>(
    () => (document.documentElement.getAttribute(attr) as T | null) ?? fallback,
  )
  const set = (next: T) => {
    if (next === fallback) document.documentElement.removeAttribute(attr)
    else document.documentElement.setAttribute(attr, next)
    if (persistKey) writeStorage(persistKey, next === fallback ? null : next)
    setValue(next)
  }
  return [value, set] as const
}

const THEME_OPTIONS = [
  { value: 'system', label: '시스템' },
  { value: 'light', label: '화이트' },
  { value: 'dark', label: '다크' },
] as const satisfies readonly Option<ThemePref>[]

const QUALITY_OPTIONS = [
  { value: 'auto', label: '자동' },
  { value: 'liquid', label: '리퀴드' },
  { value: 'standard', label: '보통' },
  { value: 'lite', label: '저성능' },
] as const satisfies readonly Option<QualityPref>[]

type Scheme = 'fidelity' | 'tonal-spot' | 'vibrant'
type Font = 'pretendard' | 'system'
/** keep-all = 확정, normal = E18 재현용(어절 줄바꿈 끔) */
type Typeset = 'keep-all' | 'normal'
/** m3 = 확정(M3 토큰 + 큰 사진 카드만 large, GPT 대안 C), round = 기각안 B */
type Shape = 'm3' | 'round'
/** D-007 (토론 중): 카드 표현 · 정보 묶음 — 첫 번째가 잠정안 */
type Card = 'plain' | 'overlay' | 'row'
type Group = 'rule' | 'space'
/** D-009 (토론 중): 바탕 채도 · 표현(덜어내기 + 대비) — 첫 번째가 현재 */
type Surface = 'fidelity' | 'warm' | 'gray'
type Refine = 'current' | 'quiet'

export function Controls() {
  const theme = useTheme()
  const quality = useQuality()
  const [scheme, setScheme] = useRootAttr<Scheme>('data-scheme', 'fidelity', STORAGE_KEYS.scheme)
  const [font, setFont] = useRootAttr<Font>('data-font', 'pretendard')
  const [typeset, setTypeset] = useRootAttr<Typeset>('data-typeset', 'keep-all')
  const [shape, setShape] = useRootAttr<Shape>('data-shape', 'm3')
  const [card, setCard] = useRootAttr<Card>('data-card', 'plain')
  const [group, setGroup] = useRootAttr<Group>('data-group', 'rule')
  const [surface, setSurface] = useRootAttr<Surface>('data-surface', 'fidelity')
  const [refine, setRefine] = useRootAttr<Refine>('data-refine', 'current')
  const savedScheme = readStorage(STORAGE_KEYS.scheme)

  return (
    <section className={styles.controls} aria-label="표시 설정">
      <div className={styles.controlsRow}>
        <Segmented
          legend="테마"
          hint={`적용: ${theme.theme === 'dark' ? '다크' : '화이트'}`}
          options={THEME_OPTIONS}
          value={theme.pref}
          onChange={theme.setPref}
        />
        <Segmented
          legend="품질"
          hint={`적용: ${quality.quality}`}
          options={QUALITY_OPTIONS}
          value={quality.pref}
          onChange={quality.setPref}
        />
      </div>
      <p className={styles.controlsTitle}>
        D-001 비교{' '}
        <span className={styles.hint}>
          · 첫 번째가 확정안 (CONVERGED) · 나머지는 기각안 · 재현용
        </span>
      </p>
      <div className={styles.controlsRow}>
        <Segmented
          legend="#1 스킴"
          hint={savedScheme ? '다른 화면에도 적용 중' : undefined}
          options={[
            { value: 'fidelity', label: 'A Fidelity' },
            { value: 'tonal-spot', label: 'B Tonal Spot' },
            { value: 'vibrant', label: 'C Vibrant' },
          ]}
          value={scheme}
          onChange={setScheme}
        />
        <Segmented
          legend="#4 글꼴"
          options={[
            { value: 'pretendard', label: 'Pretendard' },
            { value: 'system', label: '기각 B 시스템' },
          ]}
          value={font}
          onChange={setFont}
        />
        <Segmented
          legend="#5 줄바꿈"
          options={[
            { value: 'keep-all', label: 'M3 원값 + 어절 단위' },
            { value: 'normal', label: '어절 단위 끔 (E18 재현)' },
          ]}
          value={typeset}
          onChange={setTypeset}
        />
        <Segmented
          legend="#6 모서리"
          options={[
            { value: 'm3', label: 'M3 + 큰 사진 카드 large' },
            { value: 'round', label: '기각 B 키움' },
          ]}
          value={shape}
          onChange={setShape}
        />
      </div>
      <p className={styles.controlsTitle}>
        D-007 비교{' '}
        <span className={styles.hint}>
          · 토론 중 · 첫 번째가 잠정안 · 연한 색 상자는 후보에서 제외
        </span>
      </p>
      <div className={styles.controlsRow}>
        <Segmented
          legend="#2 사진 카드"
          options={[
            { value: 'plain', label: 'A 상자 없음' },
            { value: 'overlay', label: 'B 사진 위 글자' },
            { value: 'row', label: 'C 편집형 목록' },
          ]}
          value={card}
          onChange={setCard}
        />
        <Segmented
          legend="#3 정보 묶음"
          options={[
            { value: 'rule', label: 'A 위 가는 선' },
            { value: 'space', label: 'B 여백만' },
          ]}
          value={group}
          onChange={setGroup}
        />
      </div>
      <p className={styles.controlsTitle}>
        D-009 비교{' '}
        <span className={styles.hint}>
          · 토론 중 · 첫 번째가 현재 · 바탕은 강조색을 두고 중립 채도만 바꾼다
        </span>
      </p>
      <div className={styles.controlsRow}>
        <Segmented
          legend="#1 바탕"
          options={[
            { value: 'fidelity', label: '현재 Fidelity (살구)' },
            { value: 'warm', label: '따뜻한 종이 (채도 1)' },
            { value: 'gray', label: '무채색 (채도 0)' },
          ]}
          value={surface}
          onChange={setSurface}
        />
        <Segmented
          legend="#2 표현"
          hint="표본 · 상세 고정 탭 장면"
          options={[
            { value: 'current', label: '현재' },
            { value: 'quiet', label: '덜어내기 + 대비 (제안)' },
          ]}
          value={refine}
          onChange={setRefine}
        />
      </div>
    </section>
  )
}
