import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readStorage, STORAGE_KEYS, writeStorage } from '../theme/storage'
import { useMediaQuery } from '../theme/useMediaQuery'
import { QualityContext } from './QualityContext'
import {
  parsePref,
  readQualitySignals,
  REDUCED_MOTION,
  REDUCED_TRANSPARENCY,
  resolveQuality,
  type QualityPref,
} from './detect'

/**
 * 글래스 / 라이트 품질 모드 (1-Pager 017). 테마와 독립적이다.
 * 처음에는 auto(기기 성능 등급)로 고르고, 사용자가 고르면 그 값을 저장해 계속 쓴다.
 * OS의 투명도 · 동작 줄이기 설정이 실행 중에 바뀌면 auto 결과도 다시 계산한다.
 */
export function QualityProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<QualityPref>(() =>
    parsePref(readStorage(STORAGE_KEYS.quality)),
  )
  const reducedTransparency = useMediaQuery(REDUCED_TRANSPARENCY)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)

  const quality = useMemo(
    () =>
      resolveQuality(pref, { ...readQualitySignals(), reducedTransparency, reducedMotion }),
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
