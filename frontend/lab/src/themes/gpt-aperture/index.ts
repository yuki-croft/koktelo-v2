import type { LabTheme } from '../../site/theme'
import { ApertureShell } from './Shell'
import { ApertureHome, ApertureCatalog, ApertureDetail } from './Screens'
import './theme.css'
export const gptAperture: LabTheme = {
  id: 'gpt-aperture',
  name: '파노라마 컷',
  author: 'gpt',
  origin:
    'imweb DIVINE의 사진을 가로지르는 거대 글자·화면 경계 밖으로 이어지는 크기, Archive의 크기 차이, Alidoost의 연속 이동 렌즈',
  structure:
    '작은 상단 색인 → 사진을 가리지 않는 완전한 한글 이름 → 화면 폭 사진과 잘려 이어지는 원어 → 사진 이음매의 유리 선택부. 도감은 가로 필름 같은 큰 사진 색인, 상세는 붙박이 사진과 오른쪽 읽기 면.',
  nav: '위쪽 얇은 텍스트 색인(넓으면 한 줄, 좁으면 3열), 선택 렌즈는 사진의 장면 이동에 집중',
  layout: {
    cocktails: 'index',
    recommend: 'split',
    community: 'feed',
    post: 'aside',
    write: 'single',
    me: 'stack',
    login: 'split',
  },
  glass:
    '홈의 장면 선택·상세의 스크롤 위치 목차에 공용 GlassNav 하나. 외곽 굴절과 실제 스프링 이동. 상세는 재료·만드는 법·맛을 연속해서 읽으며 본문은 불투명.',
  removed: '사진을 글자 안에만 가두던 마스크·빈 첫 화면·전 영역 동일 격자·자동 재생',
  risk: '거대 원어가 한글 이름을 압도하거나 첫 행동이 아래로 밀리면 실패. 움직임은 직접 선택할 때만, lite/동작감소는 즉시 전환.',
  Shell: ApertureShell,
  screens: { home: ApertureHome, cocktails: ApertureCatalog, detail: ApertureDetail },
}
