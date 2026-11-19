import type { LabTheme } from '../../site/theme'
import { PrismShell } from './Shell'
import { PrismHome, PrismDetail, PrismRecommend } from './Screens'
import './theme.css'
export const gptPrism: LabTheme = {
  id: 'gpt-prism',
  name: '이음새 바',
  author: 'gpt',
  origin:
    'Liquid Glass UI–A Soft Motion Experiment의 둥근 조작부와 겹친 깊이, Alidoost의 움직이는 선택 렌즈, Swap box의 기능 이음매',
  structure:
    '한 장의 큰 사진이 위 공간, 읽고 조작하는 불투명 면이 아래 공간. 홈은 취향 하나→사진/이름/레시피 하나, 상세는 사진과 재료 이음매에서 잔 수 조절. 추천은 실제 사진 미리보기 또는 재료 선택과 결과를 연결한 두 면.',
  nav: '데스크톱 상단 유리 내비, 모바일 하단 6항목 유리 내비. 선택 렌즈가 현재 위치를 따라감',
  layout: {
    cocktails: 'grid',
    recommend: 'split',
    community: 'split',
    post: 'single',
    write: 'aside',
    me: 'aside',
    login: 'center',
  },
  glass:
    '공용 GlassNav로 전역 내비와 취향 선택. 상세 이음매 잔 수는 dock 재질. 홈 2굴절/상세 2굴절 상한, 본문을 유리로 채우지 않음.',
  removed: '여러 위젯을 동시에 보여주는 대시보드·파스텔 배경 상자·자동 넘김·사진 위 긴 본문',
  risk: '사진과 이음매 조작이 무관하게 보이거나 유리 때문에 라벨이 흐리면 실패. 추천은 시연 결과이며 업로드 사진을 분석한다고 주장하지 않는다.',
  Shell: PrismShell,
  screens: { home: PrismHome, detail: PrismDetail, recommend: PrismRecommend },
}
