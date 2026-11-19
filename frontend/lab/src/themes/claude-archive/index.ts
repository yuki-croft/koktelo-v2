import type { LabTheme } from '../../site/theme'
import './archive.css'
import { ArchiveDetail, ArchiveHome } from './Screens'
import { ArchiveShell } from './Shell'

export const claudeArchive: LabTheme = {
  id: 'claude-archive',
  name: '바 노트 아카이브',
  author: 'claude',
  origin:
    '레퍼런스 imweb Archive 템플릿(흩어진 크기 다른 사진 · 여백 · 펜 동그라미와 화살표 · 손글씨 · 작은 머리 + 거대한 이름 "Archive." · (2024)) + designdb 2026 트렌드 #5 인간적인 불완전함 · #6 안티 디자인(겹침 · 비대칭) — R-001 P6 · P5 · P4',
  structure:
    '사이트 = 누군가 쓰던 칵테일 스크랩북. 머리는 Archive처럼 왼쪽 목록 · 가운데 작은 "콕텔로." · 오른쪽 찾기. 홈 첫 장면은 크기 · 기울기가 다른 사진 여섯 장의 콜라주(스크롤하면 장마다 다른 속도로 지나감) 위로 거대한 "콕텔로."가 사진 뒤에 깔리고, 보는 사진마다 펜 고리와 화살표 메모가 따라간다. 그 아래 Welcome 세 칸 → 엇갈린 작품 색인(Works) → 여백에 펜 메모가 달린 바 노트. 상세는 번호 · 거대한 이름 · (연도) 머리 아래 고정 사진 + 노트 칸: 가진 재료에 동그라미, 끝낸 단계는 손으로 지우고 펜 화살표가 다음 단계로 옮겨 간다, 맛은 바를 그어 센다',
  nav: '위 한 줄 — 왼쪽 메뉴(지금 페이지에 펜 동그라미, 페이지를 옮기면 새로 그려짐) · 가운데 "콕텔로." · 오른쪽 찾기, "···"은 유리 시트 전체 목록. 좁은 화면은 "목록 ···"만',
  layout: {
    // 스크랩북: 글 옆 여백에 적는다(게시글 · 글쓰기 옆 칸), 추천은 한 장에 1 · 2 · 3 차례로 적어 내려간다
    recommend: 'steps',
    post: 'aside',
    write: 'aside',
  },
  glass: '"···" 전체 목록 유리 시트(sheet) 하나뿐 — 종이 · 펜 은유에 유리가 끼면 재질이 섞인다. 사진 위에는 유리 대신 펜 자국',
  removed: '카드 상자 · 칩 알약 · 밑줄 탭 · 체크박스(동그라미와 지우는 줄이 대신한다) · 하단 독 · 아이콘 내비 · 사진 모서리',
  risk: '펜 자국이 많아지면 낙서장처럼 산만하다(한 화면에 동시에 그려지는 표시 3개 이하로). 손글씨 글꼴이 없어 "손맛"이 기울기 · 선에만 기대므로 약하게 읽힐 수 있다. 콜라주는 넓은 화면에서 첫 정보(무엇을 누르나)가 늦다',
  Shell: ArchiveShell,
  screens: { home: ArchiveHome, detail: ArchiveDetail },
}
