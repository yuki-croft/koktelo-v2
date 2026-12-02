import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ThemePref } from '../../shared/api'
import { ThemeContext, type Theme } from './ThemeContext'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'
import { useMediaQuery } from './useMediaQuery'

function initialPref(): ThemePref {
  const saved = readStorage(STORAGE_KEYS.theme)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

/**
 * 화이트 / 다크 테마. 첫 화면은 index.html 부트 스크립트가 이미 data-theme을 정해 두었고,
 * 여기서는 이후 변경(설정 화면 · OS 전환)을 반영한다.
 * 로그인 사용자의 서버 설정(Me.themePref) 동기화는 설정 화면(T-0022)에서 setPref로 한다.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(initialPref)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const theme: Theme = pref === 'system' ? (systemDark ? 'dark' : 'light') : pref

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const setPref = useCallback((next: ThemePref) => {
    writeStorage(STORAGE_KEYS.theme, next === 'system' ? null : next)
    setPrefState(next)
  }, [])

  const value = useMemo(() => ({ pref, theme, setPref }), [pref, theme, setPref])
  return <ThemeContext value={value}>{children}</ThemeContext>
}
