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
import './controls.css'
import './navigation.css'
import './ingredients.css'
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
  origin: 'Apple의 Liquid Glass에서 착안한 투명 조작면과 이동하는 선택 렌즈',
  structure:
    '수면 위에는 이동과 선택, 아래에는 사진과 읽기 면을 둔다. 도감은 검색·필터와 목록, 추천은 입력과 결과, 저널은 표지와 색인, 글쓰기는 원고와 교정지로 구성한다.',
  nav: '데스크톱은 상단 이동 렌즈, 모바일은 하단 유리 독',
  glass: '주 메뉴의 큰 이동 렌즈, 사진 위 선택 바, 추천·편집·내 바의 낮은 유리 탭과 확장 목록',
  removed: '반복 카드와 사진 중앙의 굴절',
  risk: '스크롤 중에도 메뉴 글자를 읽을 수 있도록 글자 주변의 대비를 유지한다.',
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
