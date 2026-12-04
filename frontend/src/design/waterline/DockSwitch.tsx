import type { ReactNode } from 'react'
import { WaterlineNav } from './WaterlineNav'

type Option<T extends string> = { value: T; label: string; icon?: ReactNode }

type Props<T extends string> = {
  label: string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
  className?: string
}

/**
 * 화면 안의 보기 전환(AI 상담 · 운영팀 문의, 커뮤니티 운영 범위 등)을 하단 독과 같은 모양으로 그린다(1-Pager 018).
 * 예전 `.glass-switch` 버블 대신 독의 유리 바 · 렌즈를 그대로 쓴다.
 */
export function DockSwitch<T extends string>({ label, value, options, onChange, className }: Props<T>) {
  return (
    <WaterlineNav
      activeKey={value}
      appearance="dock"
      className={`wl-choice ${className ?? ''}`}
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-current={option.value === value || undefined}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          <span className="wl-nav-label">{option.label}</span>
        </button>
      ))}
    </WaterlineNav>
  )
}
