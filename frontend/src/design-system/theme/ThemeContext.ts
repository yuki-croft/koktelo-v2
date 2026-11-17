import { createContext, useContext } from 'react'
import type { ThemePref } from '../../shared/api'

export type Theme = 'light' | 'dark'

export interface ThemeContextValue {
  /** 사용자 설정 (system = OS를 따름) */
  pref: ThemePref
  /** 실제 적용된 테마 */
  theme: Theme
  setPref: (pref: ThemePref) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme은 ThemeProvider 안에서만 쓸 수 있습니다')
  return value
}
