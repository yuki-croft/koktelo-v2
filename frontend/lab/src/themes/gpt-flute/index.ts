import type { LabTheme } from '../../site/theme'
import { StudioShell, FluteHome, FluteDetail } from './Frame'
export const gptFlute: LabTheme = {
  id: 'gpt-flute',
  name: '골유리 창',
  author: 'gpt',
  origin: '건축용 골유리의 반복 단면과 Liquid Glass Switch의 두 상태',
  structure: '여백에 이름과 사진 색인을 놓고, 옆 사진 위의 골유리 창을 열어 원본을 본다.',
  nav: '상단 텍스트 색인',
  glass: '투명 골마다 사진의 다른 단면이 보이고 실제 굴절 손잡이로 창을 연다.',
  removed: '사진 위 본문과 자동 넘김',
  risk: '골의 수가 많으면 잔의 윤곽이 끊길 수 있다.',
  layout: { cocktails: 'index', recommend: 'tabs', community: 'feed', login: 'split' },
  Shell: StudioShell,
  screens: { home: FluteHome, detail: FluteDetail },
}
