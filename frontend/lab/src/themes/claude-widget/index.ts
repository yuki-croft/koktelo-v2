import type { LabTheme } from '../../site/theme'
import './widget.css'
import { WidgetDetail, WidgetHome } from './Screens'
import { WidgetShell } from './Shell'

export const claudeWidget: LabTheme = {
  id: 'claude-widget',
  name: '유리 위젯',
  author: 'claude',
  origin:
    '레퍼런스 liquidglassdesign.com/ui — Smart Stack Concept(위젯 보드 · 넘기는 스택), Audio Player Card(사진 위 유리 카드 · 파형 · 앞뒤 버튼), Liquid Glass Profile Cards(사진이 녹아 이름띠), Swap box(두 면의 이음매에 걸친 조작), iOS 26 Buttons(사진 색을 띤 유리 · 차례로 켜지는 화살촉), 가장자리 굴절 내비 — R-001 P1 · P2 · P3 · P4 · P8',
  structure:
    '사이트 = 사진 위 위젯 보드. 홈 · 상세는 화면 전체가 지금 고른 칵테일 사진이고 유리가 그 위에 떠서 그 색을 띤다. 홈: 레시피 플레이어(넓게) + 스마트 스택(세로로 넘기면 장이 겹쳐 쌓이고, 멈춘 잔으로 뒤 사진 · 플레이어가 바뀜) + 내 바(굴러 바뀌는 숫자 · 추천 버튼) · 최신 글. 상세: 화면 가득한 사진 아래쪽이 녹아 이름띠가 되고(띠 속 사진은 고정 — 스크롤하면 띠가 사진 위를 지나며 녹는다), 사진과 유리 레시피 시트의 이음매에 잔 수 조절이 걸쳐 있어 바꾸면 분량이 굴러 바뀐다. 다른 페이지는 종이 바탕에 둥근 사진',
  nav: 'iOS 26식 유리 알약 하나 — 넓은 화면은 위 가운데(아이콘 + 글자), 좁은 화면은 아래 가운데. 선택 렌즈가 항목 사이를 굴절하며 옮겨 간다. 이름은 왼쪽 위에 글자로만',
  layout: {
    // 위젯 앱: 추천은 탭 하나씩(기본), 글쓰기는 위젯처럼 미리보기를 옆에, 로그인은 사진 2단
    write: 'aside',
    login: 'split',
  },
  glass: '주인공 — 위젯 셋(sheet) + 내비 알약(굴절 1)이 홈의 4개, 상세는 이음매 조절(control) · 레시피 시트 · 내비 3개. 이름띠와 스택 카드의 녹은 사진은 backdrop-filter가 아니라 사진 복사본에 변위 필터(standard는 흐림, lite는 끔)',
  removed: '페이지 머리 영역 · 카드 테두리 · 큰 제목 블록 · 목록형 홈(홈에는 위젯 셋뿐)',
  risk: '사진이 바탕이라 글자 대비가 사진마다 달라진다(위젯 유리가 받쳐야 함). 위젯 보드가 "앱 흉내"로 읽혀 웹사이트다움이 약할 수 있다. 녹이는 필터는 저사양에서 비싸다(standard · lite에서 줄임). 스택을 세로로 넘기는 것을 모를 수 있다(화살표 · 점으로 보완)',
  Shell: WidgetShell,
  screens: { home: WidgetHome, detail: WidgetDetail },
}
