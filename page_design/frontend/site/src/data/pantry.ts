import { COCKTAILS, type Cocktail } from './cocktails'

/**
 * 재료 선택 창의 재료 — 도감 칵테일에 실제로 쓰이는 재료만 (물 제외).
 * 사진은 TheCocktailDB 공개 재료 이미지 URL만 쓴다(파일을 저장소에 넣지 않는다).
 */
export const PANTRY_GROUPS = ['기주', '리큐어', '와인 · 베르무트', '비터스', '시럽 · 감미료', '탄산 · 믹서', '과일 · 가니시'] as const
export type PantryGroup = (typeof PANTRY_GROUPS)[number]

export interface PantryItem {
  name: string
  group: PantryGroup
  /** TheCocktailDB 재료 이름 (사진 주소) */
  en: string
}

export const PANTRY: PantryItem[] = [
  { name: '진', group: '기주', en: 'Gin' },
  { name: '화이트 럼', group: '기주', en: 'White Rum' },
  { name: '테킬라', group: '기주', en: 'Tequila' },
  { name: '보드카', group: '기주', en: 'Vodka' },
  { name: '버번 위스키', group: '기주', en: 'Bourbon' },
  { name: '라이 위스키', group: '기주', en: 'Rye Whiskey' },
  { name: '캄파리', group: '리큐어', en: 'Campari' },
  { name: '아페롤', group: '리큐어', en: 'Aperol' },
  { name: '트리플 섹', group: '리큐어', en: 'Triple Sec' },
  { name: '커피 리큐어', group: '리큐어', en: 'Coffee Liqueur' },
  { name: '스위트 베르무트', group: '와인 · 베르무트', en: 'Sweet Vermouth' },
  { name: '드라이 베르무트', group: '와인 · 베르무트', en: 'Dry Vermouth' },
  { name: '프로세코', group: '와인 · 베르무트', en: 'Prosecco' },
  { name: '앙고스투라 비터스', group: '비터스', en: 'Angostura Bitters' },
  { name: '설탕 시럽', group: '시럽 · 감미료', en: 'Sugar Syrup' },
  { name: '각설탕', group: '시럽 · 감미료', en: 'Sugar' },
  { name: '소금', group: '시럽 · 감미료', en: 'Salt' },
  { name: '소다수', group: '탄산 · 믹서', en: 'Soda Water' },
  { name: '진저 비어', group: '탄산 · 믹서', en: 'Ginger Beer' },
  { name: '에스프레소', group: '탄산 · 믹서', en: 'Espresso' },
  { name: '라임즙', group: '과일 · 가니시', en: 'Lime Juice' },
  { name: '레몬즙', group: '과일 · 가니시', en: 'Lemon Juice' },
  { name: '레몬 조각', group: '과일 · 가니시', en: 'Lemon' },
  { name: '오렌지 조각', group: '과일 · 가니시', en: 'Orange' },
  { name: '오렌지 껍질', group: '과일 · 가니시', en: 'Orange Peel' },
  { name: '민트', group: '과일 · 가니시', en: 'Mint' },
  { name: '체리', group: '과일 · 가니시', en: 'Cherry' },
  { name: '올리브', group: '과일 · 가니시', en: 'Olive' },
]

export function pantryPhoto(item: PantryItem): string {
  return `https://www.thecocktaildb.com/images/ingredients/${encodeURIComponent(item.en)}-Medium.png`
}

export interface PantryMatch {
  cocktail: Cocktail
  have: string[]
  missing: string[]
}

/** 고른 재료로 만들 수 있는 정도 — 가진 재료가 많고 부족한 재료가 적은 순 (물 · 장식 없는 재료는 세지 않음) */
export function matchPantry(selected: readonly string[]): PantryMatch[] {
  const known = new Set(PANTRY.map((p) => p.name))
  return COCKTAILS.map((cocktail) => {
    const needed = cocktail.ingredients.map((i) => i.name).filter((n) => known.has(n))
    const have = needed.filter((n) => selected.includes(n))
    return { cocktail, have, missing: needed.filter((n) => !selected.includes(n)) }
  })
    .filter((m) => m.have.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length || b.have.length - a.have.length)
}
