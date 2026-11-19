import { useId, type KeyboardEvent } from 'react'
import { GlassNav } from '@ds/glass/GlassNav'
/** 선택 의미는 즉시 바꾸고 공용 유리 렌즈가 뒤따른다. 키보드는 표준 탭 순서를 따른다. */
export function LensChoices({
  items,
  value,
  onChange,
  label,
  panelId,
  className,
}: {
  items: readonly string[]
  value: number
  onChange: (value: number) => void
  label: string
  panelId: string
  className: string
}) {
  const id = useId()
  function key(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let next: number
    if (e.key === 'ArrowRight') next = (i + 1) % items.length
    else if (e.key === 'ArrowLeft') next = (i + items.length - 1) % items.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    else return
    e.preventDefault()
    onChange(next)
    e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
  }
  return (
    <GlassNav className={className} activeKey={value} role="tablist" aria-label={label}>
      {items.map((text, i) => (
        <button
          key={text}
          type="button"
          id={id + '-' + i}
          role="tab"
          aria-selected={value === i}
          aria-current={value === i ? true : undefined}
          aria-controls={panelId}
          tabIndex={value === i ? 0 : -1}
          onClick={() => onChange(i)}
          onKeyDown={(e) => key(e, i)}
        >
          {text}
        </button>
      ))}
    </GlassNav>
  )
}
