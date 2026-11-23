import type { LabTheme } from '../site/theme'
import { base } from './base'
import { claudeArchive } from './claude-archive'
import { claudeGallery } from './claude-gallery'
import { claudeGoyojae } from './claude-goyojae'
import { claudeLens } from './claude-lens'
import { claudeScore } from './claude-score'
import { claudeWidget } from './claude-widget'
import { gptExposure } from './gpt-exposure'
import { gptFold } from './gpt-fold'
import { gptAperture } from './gpt-aperture'
import { gptPrism } from './gpt-prism'
import { gptFlute } from './gpt-flute'
import { gptMeniscus } from './gpt-meniscus'
import { gptWaterline } from './gpt-waterline'

/**
 * 후보 등록부 — 콘솔 버튼 순서 = 이 배열 순서.
 * 새 후보: `themes/<작성자>-<이름>/index.tsx`를 만들고 여기에 import 한 줄 + 배열 한 칸을 **추가만** 한다 (ADR-018).
 * id는 `base` · `claude-*` · `gpt-*` (작성자 접두사 필수).
 */
export const THEMES: LabTheme[] = [base, claudeGallery, claudeScore, claudeLens, gptExposure, gptFold, claudeArchive, claudeGoyojae, claudeWidget, gptAperture, gptPrism, gptFlute, gptMeniscus, gptWaterline]

export const THEME_IDS: readonly string[] = THEMES.map((t) => t.id)

export function findTheme(id: string): LabTheme {
  return THEMES.find((t) => t.id === id) ?? base
}
