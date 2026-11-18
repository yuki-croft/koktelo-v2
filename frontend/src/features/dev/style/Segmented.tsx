import { useId } from 'react'
import styles from './StyleGuide.module.css'

export interface Option<T extends string> {
  value: T
  label: string
}

export function Segmented<T extends string>(props: {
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
