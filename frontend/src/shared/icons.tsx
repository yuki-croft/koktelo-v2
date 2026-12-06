import type { CSSProperties } from 'react'

/**
 * Material Symbols Outlined 아이콘 (레퍼런스 M3Icon과 같은 폰트, 1-Pager 016).
 * 예전 아이콘 이름을 그대로 내보내 화면 코드는 import 경로만 바꿨다(lucide-react는 의존성에서 뺐다).
 * fill="currentColor"면 채운 모양(FILL 1), strokeWidth는 글자 굵기(wght)로 옮긴다.
 */
export type IconProps = {
  size?: number
  fill?: string
  strokeWidth?: number
  className?: string
  style?: CSSProperties
  'aria-hidden'?: boolean | 'true' | 'false'
  'aria-label'?: string
}

function weightOf(strokeWidth?: number) {
  if (strokeWidth === undefined) return undefined
  if (strokeWidth <= 1.5) return 300
  if (strokeWidth >= 2.5) return 600
  return 400
}

export function Icon({
  name,
  size = 22,
  fill,
  strokeWidth,
  className = '',
  style,
  ...aria
}: IconProps & { name: string }) {
  const filled = Boolean(fill && fill !== 'none')
  const weight = weightOf(strokeWidth)
  const vars = weight ? ({ '--kt-icon-weight': weight } as CSSProperties) : undefined
  const label = aria['aria-label']
  return (
    <span
      className={`material-symbols-outlined kt-icon ${filled ? 'is-filled' : ''} ${className}`.trim()}
      style={{ fontSize: `${size}px`, ...vars, ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : (aria['aria-hidden'] ?? true)}
      translate="no"
    >
      {name}
    </span>
  )
}

const symbol = (name: string) => {
  const Glyph = (props: IconProps) => <Icon name={name} {...props} />
  Glyph.displayName = `Icon(${name})`
  return Glyph
}

export type IconComponent = ReturnType<typeof symbol>

export const ArrowUpRight = symbol('arrow_outward')
export const BarChart3 = symbol('bar_chart')
export const Bell = symbol('notifications')
export const BookOpen = symbol('menu_book')
export const Bookmark = symbol('bookmark')
export const Bolt = symbol('bolt')
export const Check = symbol('check')
export const ChevronDown = symbol('expand_more')
export const CircleAlert = symbol('error')
export const ClipboardList = symbol('assignment')
export const Flag = symbol('flag')
export const Headphones = symbol('headset_mic')
export const Heart = symbol('favorite')
export const ImageOff = symbol('hide_image')
export const Inbox = symbol('inbox')
export const Laptop = symbol('computer')
export const LifeBuoy = symbol('support')
export const Link2 = symbol('link')
export const LoaderCircle = symbol('progress_activity')
export const MessageCircle = symbol('chat_bubble')
export const MessagesSquare = symbol('forum')
export const Moon = symbol('dark_mode')
export const Plus = symbol('add')
export const Search = symbol('search')
export const Settings = symbol('settings')
export const Sparkles = symbol('auto_awesome')
export const Shield = symbol('shield')
export const ShieldCheck = symbol('verified_user')
export const Sun = symbol('light_mode')
export const UserRound = symbol('person')
export const Users = symbol('group')
export const X = symbol('close')
