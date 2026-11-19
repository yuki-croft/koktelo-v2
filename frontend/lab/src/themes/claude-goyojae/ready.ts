import { COCKTAILS } from '../../data/cocktails'
import { ME } from '../../data/community'

/** 지금 가진 재료(ME.bar)로 바로 만들 수 있는 잔 — 떠 있는 "오늘 밤" 창 · 상세의 재료 표시에 쓴다 */
export const READY = COCKTAILS.filter((c) => c.ingredients.filter((i) => i.ml !== undefined).every((i) => ME.bar.includes(i.name)))
