import type { LabTheme } from '../../site/theme'
import './score.css'
import { ScoreDetail, ScoreHome } from './Screens'
import { ScoreShell } from './Shell'

export const claudeScore: LabTheme = {
  id: 'claude-score',
  name: '지시문 악보',
  author: 'claude',
  origin: '플럭서스 지시문 · 존 케이지의 그래픽 악보 — 작품은 사물이 아니라 수행할 지시문, 시간은 가로로 그린다 (D-012 C2)',
  structure:
    '사이트 = 악보 묶음. 머리는 다섯 줄 오선, 메뉴는 오선 위 음표(지금 페이지 = 음표 머리), 스크롤하면 유리 재생 헤드가 오선을 지나간다. 홈은 오늘의 지시문 → 악보 목록(재료 비율 칸 + 수행 시간) → 응답. 목록은 사진 대신 줄. 상세는 재생 가능한 악보 · 편성(재료) · 셈여림(맛)',
  glass: '오선 위 스크롤 재생 헤드 + 상세의 재생 헤드 버튼 (둘 다 control, 지나가는 오선을 휘게 한다)',
  removed: '사진 큰 장면(작은 흑백 썸네일만, 올리면 색이 돌아온다) · 카드 · 아이콘 내비 · 하단 독 · 별점(맛은 셈여림 글자)',
  risk: '사진 없는 첫인상이 차갑다. 글자가 많아 젖은 손 · 작은 화면에서 읽기 부담. 시간(초)은 시연 값이라 실제 제조 시간처럼 읽히면 안 된다',
  nav: '머리의 다섯 줄 오선 위 음표 메뉴, 스크롤하면 유리 재생 헤드가 오선을 지난다',
  layout: {
    // 악보: 칵테일은 악보의 한 줄(도감 한 줄 목록), 지시문은 1 · 2 · 3 차례로(추천), 게시판은 성부처럼 나란한 파트(커뮤니티 열)
    cocktails: 'rows',
    recommend: 'steps',
    community: 'columns',
    write: 'aside',
  },
  Shell: ScoreShell,
  screens: { home: ScoreHome, detail: ScoreDetail },
}
