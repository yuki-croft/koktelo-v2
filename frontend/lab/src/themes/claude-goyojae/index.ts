import type { LabTheme } from '../../site/theme'
import './goyojae.css'
import { GoyojaeDetail, GoyojaeHome } from './Screens'
import { GoyojaeShell } from './Shell'

export const claudeGoyojae: LabTheme = {
  id: 'claude-goyojae',
  name: '고요재 바',
  author: 'claude',
  origin:
    '레퍼런스 imweb Hanok Stay(가운데 이름 + 영문 부제, 사진 위 세로 한자 한 줄, 좁은 글 칸 + 넓은 사진, 왼쪽 세로 분류 + 옆으로 늘어선 방 사진, 구석에 떠 있는 예약 창) + Time Stood Still(왼쪽 세로 글자 메뉴, 넘기는 전시 배너, 굵은 영문 제목 EXHIBITION · NEW ARRIVAL과 한 줄 부제) — R-001 P5 · P4 · P8',
  structure:
    '사이트 = 조용한 한옥 바. 머리 가운데 "콕텔로 / HOUSE OF STILL DRINKS", 넓은 화면은 왼쪽에 영문+한글 세로 메뉴가 고정되고 오른쪽이 전시 칸. 홈: 사진이 아주 천천히 다가오는 넘김 배너(세로 문장이 한 자씩 먹처럼 내려앉음, 진행선이 다 차면 다음 장) → 이번 주의 잔(좁은 글 칸 + 위에서 열리는 넓은 사진) → EXHIBITION 셋 → 왼쪽 세로 분류로 거르는 옆 넘김 도감 → BOARD. 상세: 세로 이름 · 사진 · 글 세 칸, 읽고 있는 단계에만 먹선이 스민다. 모든 페이지 구석에 "오늘 밤" 유리 창(지금 재료로 만들 수 있는 잔)이 떠 있고, 읽어 내려가면 알약으로 접힌다',
  nav: '가운데 이름 + 영문 부제 머리, 넓은 화면(1100px~)은 왼쪽 고정 세로 메뉴(MAIN 홈 · COLLECTION 도감 …, 지금 페이지는 짧은 선이 그어지며 들여짐), 좁은 화면은 메뉴 버튼 → 유리 시트',
  layout: {
    // 한옥의 방 배치: 분류는 왼쪽 세로 목록(도감 찾기 · 목록 2단, 커뮤니티 게시판 · 글 2단), 손님방은 프로필 옆 칸, 들어서는 문은 사진 2단
    cocktails: 'index',
    recommend: 'split',
    community: 'split',
    me: 'aside',
    login: 'split',
  },
  glass: '"오늘 밤" 떠 있는 창(sheet) — 예약 창처럼 사진 · 글 위를 지나가므로 유리여야 아래가 보인다. 좁은 화면 메뉴 시트. 배너 · 사진 위 글자에는 유리를 쓰지 않는다(세로 글자 자체가 받침 없이 선다)',
  removed: '카드 · 칩 상자 · 사진 모서리 · 아이콘 내비 · 하단 독 · 큰 버튼(글자 링크와 → 만)',
  risk: '조용함이 지나치면 첫 화면에서 할 일이 늦게 보인다(배너 아래 "이 잔 보기"가 유일한 행동). 세로 글자는 긴 이름(에스프레소 마티니)에서 높이가 커진다. 떠 있는 창이 좁은 화면 아래 내용을 가린다 — 접힘으로 버티는지 확인',
  Shell: GoyojaeShell,
  screens: { home: GoyojaeHome, detail: GoyojaeDetail },
}
