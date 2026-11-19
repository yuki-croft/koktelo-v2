import type { LabTheme } from '../../site/theme'
import { GptFoldShell } from './Shell'
import { FoldHome, FoldDetail } from './Screens'
import './theme.css'
export const gptFold: LabTheme = {
  id: 'gpt-fold',
  name: '접힌면',
  author: 'gpt',
  origin:
    'Liquid Glass-Mohammadreza Alidoost의 이동 선택부와 Soft Motion의 겹침을 열린 면/닫힌 면의 관계로 해석(D-012 G3)',
  structure:
    '가느다란 왼쪽 목차와 넓은 읽기 면. 홈은 펼쳐지는 사진 행, 상세는 항상 보이는 재료와 수동으로 펼치는 단계. 도감 한 줄 목록·추천 방법/결과 2단·커뮤니티 게시판/글 2단·글쓰기 미리보기.',
  nav: '데스크톱 왼쪽 세로 목차, 모바일은 접을 수 있는 상단 목차. 현재 페이지를 표시하며 디자인 링크 유지',
  layout: {
    cocktails: 'rows',
    recommend: 'split',
    community: 'split',
    post: 'aside',
    write: 'aside',
    me: 'aside',
    login: 'split',
  },
  glass:
    '펼친 사진 위 상세 이동 control 하나. 이름/분량/단계는 선명한 평문. 자동재생·연속 장식 동작 제외.',
  removed: '홈의 반복 카드 격자·모든 페이지를 덮는 독·제조 중 자동 단계 이동',
  risk: '접힘이 필수 정보를 숨기거나 목차가 본문 폭을 빼앗으면 실패. 이름·재료·모든 단계 문장은 계속 표시.',
  Shell: GptFoldShell,
  screens: { home: FoldHome, detail: FoldDetail },
}
