import { useId, useState } from 'react'
import type { QualityPref, ThemePref } from '../../../shared/api'
import { useQuality } from '../../../design-system/quality/QualityContext'
import { useTheme } from '../../../design-system/theme/ThemeContext'
import { readStorage, STORAGE_KEYS, writeStorage } from '../../../design-system/theme/storage'
import styles from './StyleGuide.module.css'

interface Option<T extends string> {
  value: T
  label: string
}

function Segmented<T extends string>(props: {
  legend: string
  hint?: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
}) {
  const name = useId()
  return (
    <fieldset className={styles.segmented}>
      <legend className={styles.segmentedLegend}>
        {props.legend}
        {props.hint && <span className={styles.hint}> · {props.hint}</span>}
      </legend>
      <div className={styles.segmentedTrack}>
        {props.options.map((o) => (
          <label key={o.value} className={styles.segment}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={props.value === o.value}
              onChange={() => props.onChange(o.value)}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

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
type Typeset = 'adjusted' | 'm3'
/** C = GPT 대안(D-001 M-4): 토큰은 M3 그대로, 큰 사진 카드만 large */
type Shape = 'm3' | 'round' | 'photo-large'

export function Controls() {
  const theme = useTheme()
  const quality = useQuality()
  const [scheme, setScheme] = useRootAttr<Scheme>('data-scheme', 'fidelity', STORAGE_KEYS.scheme)
  const [font, setFont] = useRootAttr<Font>('data-font', 'pretendard')
  const [typeset, setTypeset] = useRootAttr<Typeset>('data-typeset', 'adjusted')
  const [shape, setShape] = useRootAttr<Shape>('data-shape', 'm3')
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
        D-001 비교 <span className={styles.hint}>· 첫 번째가 잠정안</span>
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
            { value: 'pretendard', label: 'A Pretendard' },
            { value: 'system', label: 'B 시스템' },
          ]}
          value={font}
          onChange={setFont}
        />
        <Segmented
          legend="#5 한글 보정"
          options={[
            { value: 'adjusted', label: 'A 보정' },
            { value: 'm3', label: 'B M3 원값' },
          ]}
          value={typeset}
          onChange={setTypeset}
        />
        <Segmented
          legend="#6 모서리"
          options={[
            { value: 'm3', label: 'A M3' },
            { value: 'round', label: 'B 키움' },
            { value: 'photo-large', label: 'C 큰 사진 카드만 large' },
          ]}
          value={shape}
          onChange={setShape}
        />
      </div>
    </section>
  )
}
