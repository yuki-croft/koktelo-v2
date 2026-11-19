import type { ComponentType } from 'react'
import type { ScreenKey } from '../theme'
import { LoginScreen, MeScreen, RecommendScreen } from './Account'
import { CocktailsScreen, DetailScreen, HomeScreen } from './Catalog'
import { CommunityScreen, PostScreen, WriteScreen } from './Community'
import { DesignScreen } from './Design'

export const DEFAULT_SCREENS: Record<ScreenKey, ComponentType> = {
  home: HomeScreen,
  cocktails: CocktailsScreen,
  detail: DetailScreen,
  recommend: RecommendScreen,
  community: CommunityScreen,
  post: PostScreen,
  write: WriteScreen,
  me: MeScreen,
  login: LoginScreen,
  design: DesignScreen,
}
