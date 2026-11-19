import type { LabTheme } from '../../site/theme'
import { GptExposureShell } from './Shell'
import { ExposureHome, ExposureDetail } from './Screens'
import './theme.css'
export const gptExposure: LabTheme = {
  id: 'gpt-exposure',
  name: '감광판',
  author: 'gpt',
  origin:
    '아임웹 DIVINE의 압도적인 글자 크기와 Archive의 비대칭 여백을 사진·이름의 음각/양각 교환으로 해석(D-012 G2)',
  structure:
    '상단 브랜드 → 별도 색인 내비 → 이름을 사진으로 채운 첫 장면 → 엇갈린 사진 색인. 상세는 온전한 사진과 재료를 나란히 두고 이름 면으로 전환. 도감은 찾기/결과 2단, 커뮤니티는 게시판별 열.',
  nav: '위쪽의 두 줄 색인 내비, 모바일에서는 가로로 밀지 않고 3열로 접힘',
  layout: {
    cocktails: 'index',
    recommend: 'tabs',
    community: 'columns',
    post: 'single',
    write: 'single',
    me: 'stack',
    login: 'center',
  },
  glass:
    '홈의 주인공 사진 위 도감 이동 아이콘에 공용 control 하나. 글자 마스크/읽기 면에는 유리 제외.',
  removed: '전 화면 고정 독, 사진을 덮는 이름 상자, 모든 콘텐츠를 같은 크기로 나누는 반복 격자',
  risk: '글자 속 사진만으로 음료를 식별하기 어려움. 전체 사진 보기를 항상 제공하고 목록은 사진을 가리지 않는다.',
  Shell: GptExposureShell,
  screens: { home: ExposureHome, detail: ExposureDetail },
}
