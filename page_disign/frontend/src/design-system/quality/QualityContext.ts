import { createContext, useContext } from 'react'
import type { QualityPref } from '../../shared/api'
import type { Quality } from './detect'

export interface QualityContextValue {
  /** 사용자 설정 (auto = 자동 감지) */
  pref: QualityPref
  /** 실제 적용된 품질 모드 */
  quality: Quality
  setPref: (pref: QualityPref) => void
}

export const QualityContext = createContext<QualityContextValue | null>(null)

export function useQuality(): QualityContextValue {
  const value = useContext(QualityContext)
  if (!value) throw new Error('useQuality는 QualityProvider 안에서만 쓸 수 있습니다')
  return value
}
