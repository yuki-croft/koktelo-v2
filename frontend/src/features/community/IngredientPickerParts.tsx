import { useId } from 'react'
import { Check, Search, X } from '../../shared/icons'
import { useResource } from '../../shared/api/queries'
import type { CatalogFilters } from '../../shared/api/types'
import { SearchInput } from '../../shared/SearchInput'
import type { PickedIngredient } from './recipeLines'

/** 재료 선택 시트의 검색창 · 분류 칩 · 고른 재료 줄 (IngredientPicker) */
export function SearchBar({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const id = useId()
  return (
    <label className="wl-picker-search" htmlFor={id}>
      <Search size={20} aria-hidden />
      <SearchInput
        id={id}
        value={value}
        placeholder="재료 이름 검색 (예: 럼, 라임, 진)"
        autoComplete="off"
        onSearch={onChange}
      />
      {value && (
        <button
          type="button"
          className="wl-picker-clear"
          aria-label="검색어 지우기"
          onClick={() => onChange('')}
        >
          <X size={16} aria-hidden />
        </button>
      )}
    </label>
  )
}

export function CategoryChips({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const filters = useResource<CatalogFilters>('/meta/filters')
  const options = [{ slug: '', name: '전체' }, ...(filters.data?.ingredientCategories ?? [])]
  return (
    <div className="wl-picker-groups" role="group" aria-label="재료 분류">
      {options.map(({ slug, name }) => (
        <button
          key={slug || 'all'}
          type="button"
          aria-pressed={value === slug}
          onClick={() => onChange(value === slug ? '' : slug)}
        >
          {value === slug && <Check size={16} aria-hidden />}
          {name}
        </button>
      ))}
    </div>
  )
}

export function ChosenRow({
  picked,
  onToggle,
}: {
  picked: readonly PickedIngredient[]
  onToggle: (item: PickedIngredient) => void
}) {
  if (!picked.length) return null
  return (
    <div className="wl-picker-chosen" role="group" aria-label={`고른 재료 ${picked.length}개`}>
      {picked.map((item) => (
        <button
          key={item.slug}
          type="button"
          aria-label={`${item.name} 빼기`}
          onClick={() => onToggle(item)}
        >
          {item.name}
          <X size={14} aria-hidden />
        </button>
      ))}
    </div>
  )
}
