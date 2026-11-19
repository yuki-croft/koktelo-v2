import type { LabTheme } from '../../site/theme'
import './base.css'
import { BaseShell } from './Shell'

export const base: LabTheme = {
  id: 'base',
  name: '기준선',
  author: 'base',
  origin: '지금까지의 잠정 합의 — 따뜻한 종이 바탕, 사진 4:5, 연한 상자 없음, 유리는 내비 한 곳',
  structure: '위 앱 바 + 모바일 하단 유리 독. 홈은 사진/글 2열 첫 장면 → 분위기 → 도감 격자 → 커뮤니티 목록',
  glass: '모바일 하단 독(GlassNav) 하나 — 선택 렌즈만 굴절',
  removed: '카드 상자 · 그림자 · 색 틴트 면',
  risk: '틀린 곳은 없지만 어느 앱에나 있을 법하다 — 다른 후보를 재는 기준으로만 쓴다',
  nav: '넓은 화면은 위 막대 메뉴, 좁은 화면은 아래 유리 독',
  layout: {},
  Shell: BaseShell,
}
