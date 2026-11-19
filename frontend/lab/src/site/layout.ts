/**
 * 페이지 구조 — 디자인 후보의 내용이다. 후보는 골격(Shell: 내비 위치)과 함께
 * 페이지마다 아래 구조 중 하나를 고른다(index.ts의 layout). 홈 · 상세처럼 화면을 통째로
 * 새로 짠 곳은 그 화면이 구조다. 디자인 페이지의 "구조 바꿔 보기"로 잠깐 바꿔 보고
 * 고른 구조를 후보 index.ts에 붙여 넣는다.
 *
 * 구조는 배치(무엇이 어디에 · 몇 단 · 어떤 순서 · 탭이냐 한 페이지냐)이고, 색 · 모양은 후보 CSS 몫이다.
 */
export const LAYOUT_OPTIONS = {
  cocktails: [
    { key: 'grid', label: '사진 격자', hint: '찾기 줄 아래 사진 카드 격자' },
    { key: 'index', label: '찾기 · 목록 2단', hint: '왼쪽에 찾기(검색 · 기주 · 정렬) 고정, 오른쪽 결과' },
    { key: 'rows', label: '한 줄 목록', hint: '한 잔이 한 줄 — 번호 · 이름 · 기주 · 도수 · 시대' },
  ],
  recommend: [
    { key: 'tabs', label: '탭', hint: '세 방법 중 하나를 탭으로 골라 그 아래 결과' },
    { key: 'steps', label: '한 페이지 차례', hint: '세 방법을 1 · 2 · 3으로 한 페이지에 차례로, 결과는 맨 아래' },
    { key: 'split', label: '방법 · 결과 2단', hint: '왼쪽 세로 방법 목록, 오른쪽 입력과 결과' },
  ],
  community: [
    { key: 'feed', label: '칼럼 + 탭 + 목록', hint: '이번 주 칼럼, 게시판 탭, 글 목록 차례로' },
    { key: 'split', label: '게시판 · 글 2단', hint: '왼쪽 게시판 목록 고정, 오른쪽 칼럼과 글' },
    { key: 'columns', label: '게시판별 열', hint: '탭 없이 게시판마다 한 열씩 나란히' },
  ],
  post: [
    { key: 'single', label: '한 단', hint: '본문 → 칵테일 → 댓글 차례로' },
    { key: 'aside', label: '본문 · 옆 댓글', hint: '본문 옆에 칵테일과 댓글이 따라온다' },
  ],
  write: [
    { key: 'single', label: '한 단 양식', hint: '양식만' },
    { key: 'aside', label: '양식 · 미리보기', hint: '옆에 올라갈 모양 그대로 미리보기' },
  ],
  me: [
    { key: 'stack', label: '위아래 차례', hint: '프로필 → 내 바 → 즐겨찾기 → 설정' },
    { key: 'aside', label: '프로필 고정 · 내용', hint: '왼쪽 프로필 고정, 오른쪽 내용' },
  ],
  login: [
    { key: 'center', label: '가운데 한 칸', hint: '가운데 양식 하나' },
    { key: 'split', label: '사진 · 양식 2단', hint: '한쪽은 칵테일 사진, 한쪽은 양식' },
  ],
} as const

export type LayoutPage = keyof typeof LAYOUT_OPTIONS
export type SiteLayout = { [K in LayoutPage]: (typeof LAYOUT_OPTIONS)[K][number]['key'] }

export const LAYOUT_PAGES = Object.keys(LAYOUT_OPTIONS) as LayoutPage[]

export const PAGE_LABEL: Record<LayoutPage, string> = {
  cocktails: '도감',
  recommend: '추천',
  community: '커뮤니티',
  post: '게시글',
  write: '글쓰기',
  me: '마이',
  login: '로그인',
}

export const PAGE_PATH: Record<LayoutPage, string> = {
  cocktails: '/cocktails',
  recommend: '/recommend',
  community: '/community',
  post: '/community/posts/1',
  write: '/community/write',
  me: '/me',
  login: '/login',
}

export const DEFAULT_LAYOUT: SiteLayout = {
  cocktails: 'grid',
  recommend: 'tabs',
  community: 'feed',
  post: 'single',
  write: 'single',
  me: 'stack',
  login: 'center',
}

function isOption<K extends LayoutPage>(page: K, value: unknown): value is SiteLayout[K] {
  return LAYOUT_OPTIONS[page].some((o) => o.key === value)
}

/** 저장값 · 주소처럼 믿을 수 없는 값에서 아는 구조만 남긴다 */
export function sanitizeLayout(raw: unknown): Partial<SiteLayout> {
  if (typeof raw !== 'object' || raw === null) return {}
  const out: Partial<Record<LayoutPage, string>> = {}
  for (const page of LAYOUT_PAGES) {
    const value = (raw as Record<string, unknown>)[page]
    if (isOption(page, value)) out[page] = value
  }
  return out as Partial<SiteLayout>
}

/** 주소용: `cocktails.index~community.split` */
export function layoutParam(layout: Partial<SiteLayout>): string {
  return LAYOUT_PAGES.filter((p) => layout[p] !== undefined)
    .map((p) => `${p}.${layout[p]}`)
    .join('~')
}

export function readLayoutParam(param: string | null): Partial<SiteLayout> {
  if (!param) return {}
  const raw: Record<string, string> = {}
  for (const part of param.split('~')) {
    const [page, value] = part.split('.')
    if (page && value) raw[page] = value
  }
  return sanitizeLayout(raw)
}

/** 후보 기본 구조 위에 덮어쓴 구조 */
export function resolveLayout(theme: Partial<SiteLayout> | undefined, override: Partial<SiteLayout>): SiteLayout {
  return { ...DEFAULT_LAYOUT, ...theme, ...override }
}

/** 후보 index.ts에 붙여 넣을 조각 — 기본과 다른 페이지만 */
export function layoutCode(layout: SiteLayout): string {
  const lines = LAYOUT_PAGES.filter((p) => layout[p] !== DEFAULT_LAYOUT[p]).map((p) => `    ${p}: '${layout[p]}',`)
  if (lines.length === 0) return '  layout: {}, // 모든 페이지 기본 구조'
  return ['  layout: {', ...lines, '  },'].join('\n')
}

export function layoutLabel<K extends LayoutPage>(page: K, key: SiteLayout[K]): string {
  return LAYOUT_OPTIONS[page].find((o) => o.key === key)?.label ?? key
}
