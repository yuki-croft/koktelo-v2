import type { LabTheme } from '../../site/theme'
import './lens.css'
import { LensDetail, LensHome } from './Screens'
import { LensShell } from './Shell'

export const claudeLens: LabTheme = {
  id: 'claude-lens',
  name: '유리 구슬',
  author: 'claude',
  origin: '올라퍼 엘리아슨 · 유리 구체와 렌즈 — 보는 행위 자체가 작품, 구체는 세상을 확대하고 뒤집어 보여 준다 (D-012 C3)',
  structure:
    '사이트 = 사진을 들여다보는 곳. 앱 바 없음, 사진이 화면 끝까지. 위 왼쪽 서리 캡슐(이름 · 찾기) + 아래 가운데 유리 독이 모든 폭에서 떠 있다. 홈 첫 장면은 화면 가득한 사진 위 유리 구슬(상이 뒤집힘), 목록은 틈 없는 사진 격자 위를 돋보기 하나가 따라다닌다. 상세는 사진 위 돋보기 + 사진을 덮으며 올라온 유리 시트',
  glass: '주인공. 위 캡슐(bar) · 아래 독(dock, 렌즈 굴절 1) · 상세 시트(sheet) + 사진 복사본 렌즈(구슬 · 돋보기, backdrop-filter 아님)',
  removed: '앱 바 · 카드 테두리 · 사진 모서리 · 사진 사이 여백 · 목록의 메타 정보(이름만)',
  risk: '구슬을 움직일 줄 모를 수 있다(발견성). 작은 화면에서 손가락이 렌즈를 가린다. 사진 위 글자 대비가 사진마다 다르다',
  nav: '앱 바 없이 위에 떠 있는 유리 캡슐(이름 · 찾기) + 아래 유리 독(모든 폭)',
  layout: {
    // 렌즈: 사진이 화면을 채우고 글은 옆으로 비켜선다(추천 · 게시글 · 마이 2단, 로그인 사진 2단)
    recommend: 'split',
    post: 'aside',
    me: 'aside',
    login: 'split',
  },
  Shell: LensShell,
  screens: { home: LensHome, detail: LensDetail },
}
