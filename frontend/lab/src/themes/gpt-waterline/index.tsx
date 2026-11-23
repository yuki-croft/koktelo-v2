import type { ComponentType } from 'react'
import type { LabTheme } from '../../site/theme'
import type { LayoutPage, SiteLayout } from '../../site/layout'
import { CocktailsScreen } from '../../site/screens/Catalog'
import { CommunityScreen, PostScreen, WriteScreen } from '../../site/screens/Community'
import { RecommendScreen, LoginScreen, MeScreen } from '../../site/screens/Account'
import { usePageLayout } from '../../site/usePageLayout'
import { Shore } from './kit'
import { Home, Catalog, Detail, Recommend } from './Drinks'
import { Community, Post, Write, Me, Login } from './Journal'
import './theme.css'
const layout: SiteLayout = {
  cocktails: 'index',
  recommend: 'split',
  community: 'feed',
  post: 'aside',
  write: 'aside',
  me: 'stack',
  login: 'split',
}
function withLayout(page: LayoutPage, Original: ComponentType, Alternative: ComponentType) {
  return function Page() {
    return usePageLayout(page) === layout[page] ? <Original /> : <Alternative />
  }
}
export const gptWaterline: LabTheme = {
  id: 'gpt-waterline',
  name: '수면',
  author: 'gpt',
  origin: 'Apple의 Liquid Glass 조작 레이어와 수면에서 어긋나 보이는 사진의 경계',
  structure:
    '수면 위에는 이동과 선택, 아래에는 사진과 읽기 면을 둔다. 도감은 사진 검색대, 추천은 입력과 결과, 저널은 표지와 색인, 글쓰기는 원고와 교정지로 구성한다.',
  nav: '데스크톱은 상단 이동 렌즈, 모바일은 하단 유리 독',
  glass: '사진의 얇은 반사 띠, 선택과 계량의 투명 조작대, 로그인용 서리 시트',
  removed: '반복 카드와 입력 영역의 굴절',
  risk: '작은 화면에서 고정 독이 조작을 가리거나 반사 띠가 식별을 방해하면 높이를 줄인다.',
  layout,
  Shell: Shore,
  screens: {
    home: Home,
    detail: Detail,
    cocktails: withLayout('cocktails', Catalog, CocktailsScreen),
    recommend: withLayout('recommend', Recommend, RecommendScreen),
    community: withLayout('community', Community, CommunityScreen),
    post: withLayout('post', Post, PostScreen),
    write: withLayout('write', Write, WriteScreen),
    me: withLayout('me', Me, MeScreen),
    login: withLayout('login', Login, LoginScreen),
  },
}
