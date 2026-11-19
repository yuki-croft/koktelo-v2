import type { LabTheme } from '../../site/theme'
import './gallery.css'
import { GalleryDetail, GalleryHome } from './Screens'
import { GalleryShell } from './Shell'

export const claudeGallery: LabTheme = {
  id: 'claude-gallery',
  name: '진열장',
  author: 'claude',
  origin: '화이트 큐브 · 미니멀리즘 전시 — 작품은 여백과 벽 캡션만으로 위계가 선다 (D-012 C1)',
  structure:
    '사이트 = 전시장. 내비는 왼쪽 고정 "전시 안내판"(01~05 전시실), 좁은 화면은 "안내 02/05" → 유리 시트. 홈은 전시 제목 → 오늘의 작품(진열장 + 벽 캡션) → 엇갈려 걸린 작품들 → 강연과 기록. 상세는 작품 옆 캡션과 1 재료 · 2 만드는 법 · 3 맛 전시실 번호',
  glass: '좁은 화면 전시 안내 시트(sheet) 하나 + 작품 사진의 진열장 가장자리(유리 두께 선, backdrop-filter 아님)',
  removed: '카드 · 칩 상자 · 아이콘 내비 · 별점 · 하단 독. 버튼은 글자 링크와 검은 직사각 하나',
  risk: '여백이 많아 모바일 첫 화면 정보가 적다. 점잖아서 "도전"으로 안 읽힐 수 있다',
  Shell: GalleryShell,
  screens: { home: GalleryHome, detail: GalleryDetail },
}
