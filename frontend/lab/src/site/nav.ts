import { BookOpen, House, MessagesSquare, Palette, Sparkles, UserRound, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  /** 전시실 · 악보 같은 후보가 쓰는 번호 */
  no: string
  icon: LucideIcon
}

export const NAV: NavItem[] = [
  { to: '/', label: '홈', no: '01', icon: House },
  { to: '/cocktails', label: '도감', no: '02', icon: BookOpen },
  { to: '/recommend', label: '추천', no: '03', icon: Sparkles },
  { to: '/community', label: '커뮤니티', no: '04', icon: MessagesSquare },
  { to: '/me', label: '마이', no: '05', icon: UserRound },
  /** 디자인 실험 페이지 — 여기서 디자인을 고르면 사이트 전체가 바뀐다. 모든 후보의 내비에 반드시 있어야 한다 */
  { to: '/design', label: '디자인', no: '06', icon: Palette },
]

/** 현재 경로가 속한 내비 항목 (상세 · 글쓰기 같은 하위 경로 포함) */
export function activeNav(pathname: string): string {
  const hit = [...NAV].reverse().find((item) => item.to !== '/' && pathname.startsWith(item.to))
  return hit?.to ?? '/'
}
