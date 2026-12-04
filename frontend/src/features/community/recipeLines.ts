/** 레시피 재료 한 줄. key는 화면 목록용, 나머지는 계약 RecipeInput.ingredients 한 칸 */
export interface RecipeLine {
  key: string
  ingredientSlug: string
  ingredientName?: string
  amount: number
  unit: string
}

/** 재료 선택 시트에서 고른 재료 */
export interface PickedIngredient {
  slug: string
  name: string
}

/** 백엔드 RecipeInput.ingredients @Size(max = 30)와 같다 */
export const MAX_RECIPE_INGREDIENTS = 30

export const DEFAULT_UNIT = 'ml'

/** 지금 줄에 들어 있는 재료를 시트의 처음 선택으로 쓴다 (빈 줄 · 중복 제외) */
export function pickedFromLines(lines: readonly RecipeLine[]): PickedIngredient[] {
  const seen = new Set<string>()
  const picked: PickedIngredient[] = []
  for (const line of lines) {
    if (!line.ingredientSlug || seen.has(line.ingredientSlug)) continue
    seen.add(line.ingredientSlug)
    picked.push({ slug: line.ingredientSlug, name: line.ingredientName ?? line.ingredientSlug })
  }
  return picked
}

/**
 * 시트에서 고른 집합을 줄에 반영한다.
 * 남은 재료는 분량 · 단위를 그대로 두고 원래 순서를 지킨다. 해제한 재료와 빈 줄은 지운다.
 * 새로 고른 재료는 고른 순서대로 뒤에 붙인다. 전체는 MAX_RECIPE_INGREDIENTS개까지다.
 */
export function mergeRecipeLines(
  lines: readonly RecipeLine[],
  picked: readonly PickedIngredient[],
  newKey: () => string,
): RecipeLine[] {
  const wanted = new Map(picked.map((item) => [item.slug, item]))
  const kept = lines.filter((line) => {
    if (!line.ingredientSlug || !wanted.has(line.ingredientSlug)) return false
    wanted.delete(line.ingredientSlug)
    return true
  })
  const added = [...wanted.values()].map((item) => ({
    key: newKey(),
    ingredientSlug: item.slug,
    ingredientName: item.name,
    amount: 0,
    unit: DEFAULT_UNIT,
  }))
  return [...kept, ...added].slice(0, MAX_RECIPE_INGREDIENTS)
}

/** 선택을 켜고 끈다. 상한에 닿으면 더 담지 않는다 */
export function togglePicked(
  picked: readonly PickedIngredient[],
  item: PickedIngredient,
): PickedIngredient[] {
  if (picked.some(({ slug }) => slug === item.slug))
    return picked.filter(({ slug }) => slug !== item.slug)
  if (picked.length >= MAX_RECIPE_INGREDIENTS) return [...picked]
  return [...picked, item]
}
