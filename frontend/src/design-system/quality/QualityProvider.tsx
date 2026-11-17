import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { QualityPref } from '../../shared/api'
import { readStorage, STORAGE_KEYS, writeStorage } from '../theme/storage'
import { useMediaQuery } from '../theme/useMediaQuery'
import { QualityContext } from './QualityContext'
import { readQualitySignals, REDUCED_MOTION, REDUCED_TRANSPARENCY, resolveQuality } from './detect'

function initialPref(): QualityPref {
  const saved = readStorage(STORAGE_KEYS.quality)
  return saved === 'liquid' || saved === 'standard' || saved === 'lite' ? saved : 'auto'
}

/**
 * 리퀴드 / 보통 / 저성능 품질 모드 (DESIGN_SYSTEM §8). 테마와 독립적이다.
 * OS의 투명도 · 동작 줄이기 설정이 실행 중에 바뀌면 auto 결과도 다시 계산한다.
 */
export function QualityProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<QualityPref>(initialPref)
  const reducedTransparency = useMediaQuery(REDUCED_TRANSPARENCY)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)

  const quality = useMemo(
    () => resolveQuality(pref, { ...readQualitySignals(), reducedTransparency, reducedMotion }),
    [pref, reducedTransparency, reducedMotion],
  )

  useEffect(() => {
    document.documentElement.dataset.quality = quality
  }, [quality])

  const setPref = useCallback((next: QualityPref) => {
    writeStorage(STORAGE_KEYS.quality, next === 'auto' ? null : next)
    setPrefState(next)
  }, [])

  const value = useMemo(() => ({ pref, quality, setPref }), [pref, quality, setPref])
  return <QualityContext value={value}>{children}</QualityContext>
}
