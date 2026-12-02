import { BookOpen, House, MessagesSquare, Sparkles, UserRound, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const NAV: NavItem[] = [
  { to: '/', label: '홈', icon: House },
  { to: '/cocktails', label: '도감', icon: BookOpen },
  { to: '/recommend', label: '추천', icon: Sparkles },
  { to: '/community', label: '커뮤니티', icon: MessagesSquare },
  { to: '/me', label: '마이', icon: UserRound },
]

/** 현재 경로가 속한 내비 항목 (상세 · 글쓰기 같은 하위 경로 포함) */
export function activeNav(pathname: string): string {
  const hit = [...NAV].reverse().find((item) => item.to !== '/' && pathname.startsWith(item.to))
  return hit?.to ?? '/'
}
