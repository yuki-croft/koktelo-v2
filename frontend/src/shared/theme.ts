import { useEffect, useState } from 'react'
import type { Theme } from './api/types'

const key = 'koktelo.theme'
const media = '(prefers-color-scheme: dark)'

function storedTheme(): Theme {
  try {
    const value = localStorage.getItem(key)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(storedTheme)
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(media).matches)
  const effective = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const query = window.matchMedia(media)
    const sync = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = effective
  }, [effective])

  function changeTheme(value: Theme) {
    setTheme(value)
    try {
      localStorage.setItem(key, value)
    } catch {
      /* Keep the current session preference. */
    }
  }

  return { theme, effective, changeTheme }
}
