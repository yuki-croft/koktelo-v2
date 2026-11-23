import type { LabTheme } from '../../site/theme'
import { StudioShell } from '../gpt-flute/Frame'
import { MeasureHome, MeasureDetail } from './Measure'
export const gptMeniscus: LabTheme = {
  id: 'gpt-meniscus',
  name: '메니스커스',
  author: 'gpt',
  origin: '눈금 실린더의 오목한 액면과 Soft Motion의 겹쳐진 조작부',
  structure: '사진과 눈금관을 한쪽에, 분량 조절기를 반대쪽에 둔다. 재료와 제조법은 이어서 읽는다.',
  nav: '상단 텍스트 내비와 계량면',
  glass: '사진이 비치는 긴 눈금관. 한 잔씩 바꾸면 액면과 계량 가능한 재료 분량이 함께 바뀐다.',
  removed: '자동 재생과 단계별 페이지 전환',
  risk: '눈금관이 실제 밀리리터 눈금으로 오인될 수 있어 잔 수와 총량을 옆에 함께 쓴다.',
  layout: {
    cocktails: 'rows',
    recommend: 'split',
    community: 'split',
    write: 'single',
    login: 'center',
  },
  Shell: StudioShell,
  screens: { home: MeasureHome, detail: MeasureDetail },
}
