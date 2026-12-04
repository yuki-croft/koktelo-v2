import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, X } from '../../shared/icons'
import { withParams } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import type { Ingredient, Page } from '../../shared/api/types'
import { useDebounced } from '../../shared/location'
import { numberText } from '../../shared/text'
import { CategoryChips, ChosenRow, SearchBar } from './IngredientPickerParts'
import { MAX_RECIPE_INGREDIENTS, togglePicked, type PickedIngredient } from './recipeLines'

const PAGE_SIZE = 48

/**
 * 레시피 글쓰기의 재료 선택 시트 — 검색 · 분류 칩 · 고른 재료 줄 · 사진 격자 (1-Pager 016).
 * 여러 개를 고른 뒤 "담기"를 눌러야 반영되고, 닫으면 이번에 고른 것은 버린다.
 * 글쓰기 <form> 밖(.wl-site 바로 아래)에 그린다 — 폼 입력칸 스타일이 번지거나 검색창 Enter가 글을 제출하지 않게.
 */
export function IngredientPicker({
  initial,
  onConfirm,
  onClose,
}: {
  initial: readonly PickedIngredient[]
  onConfirm: (picked: PickedIngredient[]) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [picked, setPicked] = useState<PickedIngredient[]>(() => [...initial])

  useLayoutEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  const toggle = (item: PickedIngredient) => setPicked((current) => togglePicked(current, item))
  const full = picked.length >= MAX_RECIPE_INGREDIENTS

  return createPortal(
    <dialog
      ref={dialog}
      className="ingredient-sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <PickerHeader titleId={titleId} onClose={() => dialog.current?.close()} />
      <PickerBody picked={picked} full={full} onToggle={toggle} />
      <PickerFooter
        count={picked.length}
        full={full}
        canClear={initial.length > 0}
        onCancel={() => dialog.current?.close()}
        onConfirm={() => {
          onConfirm(picked)
          dialog.current?.close()
        }}
      />
    </dialog>,
    document.querySelector('.wl-site') ?? document.body,
  )
}

function PickerHeader({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  return (
    <header className="ingredient-sheet-head">
      <h2 id={titleId}>재료 고르기</h2>
      <button type="button" className="icon-button button-glass" aria-label="재료 고르기 닫기" onClick={onClose}>
        <X size={20} aria-hidden />
      </button>
    </header>
  )
}

function PickerBody({
  picked,
  full,
  onToggle,
}: {
  picked: readonly PickedIngredient[]
  full: boolean
  onToggle: (item: PickedIngredient) => void
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const query = useDebounced(search.trim())
  return (
    <div className="wl-picker">
      <SearchBar value={search} onChange={setSearch} />
      <CategoryChips value={category} onChange={setCategory} />
      <ChosenRow picked={picked} onToggle={onToggle} />
      <IngredientGrid
        key={`${query}|${category}`}
        query={query}
        category={category}
        picked={picked}
        full={full}
        onToggle={onToggle}
      />
    </div>
  )
}

function PickerFooter({
  count,
  full,
  canClear,
  onCancel,
  onConfirm,
}: {
  count: number
  full: boolean
  canClear: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <footer className="ingredient-sheet-foot">
      <p role="status">
        {full ? `재료는 ${MAX_RECIPE_INGREDIENTS}개까지 담을 수 있어요.` : `고른 재료 ${count}개`}
      </p>
      <button type="button" className="button button-glass" onClick={onCancel}>
        취소
      </button>
      <button
        type="button"
        className="button button-solid"
        disabled={!count && !canClear}
        onClick={onConfirm}
      >
        {count ? `${count}개 담기` : canClear ? '모두 빼기' : '담기'}
      </button>
    </footer>
  )
}

type GridProps = {
  query: string
  category: string
  picked: readonly PickedIngredient[]
  full: boolean
  onToggle: (item: PickedIngredient) => void
}

function IngredientGrid(props: GridProps) {
  const [pages, setPages] = useState(1)
  const first = useResource<Page<Ingredient>>(pagePath(props, 0))
  if (first.isPending) return <p className="wl-picker-empty" role="status">재료를 불러오는 중이에요.</p>
  if (first.isError)
    return (
      <p className="wl-picker-empty" role="alert">
        재료를 불러오지 못했어요.{' '}
        <button type="button" className="text-button" onClick={() => void first.refetch()}>
          다시 불러오기
        </button>
      </p>
    )
  if (!first.data.items.length)
    return <p className="wl-picker-empty" role="status">조건에 맞는 재료가 없어요.</p>
  const total = first.data.totalPages
  return (
    <>
      <p className="wl-picker-count">재료 {numberText(first.data.totalElements)}종</p>
      <ul className="wl-picker-grid" aria-label="재료">
        <Tiles items={first.data.items} {...props} />
        {Array.from({ length: pages - 1 }, (_, index) => (
          <MorePage key={index + 1} page={index + 1} {...props} />
        ))}
      </ul>
      {pages < total && (
        <button
          type="button"
          className="button button-glass wl-picker-more"
          onClick={() => setPages(pages + 1)}
        >
          재료 더 보기
        </button>
      )}
    </>
  )
}

function MorePage({ page, ...props }: GridProps & { page: number }) {
  const result = useResource<Page<Ingredient>>(pagePath(props, page))
  if (!result.data) return null
  return <Tiles items={result.data.items} {...props} />
}

function Tiles({ items, picked, full, onToggle }: GridProps & { items: Ingredient[] }) {
  return items.map((item) => {
    const on = picked.some(({ slug }) => slug === item.slug)
    return (
      <li key={item.slug}>
        <Tile item={item} on={on} disabled={full && !on} onToggle={onToggle} />
      </li>
    )
  })
}

function Tile({
  item,
  on,
  disabled,
  onToggle,
}: {
  item: Ingredient
  on: boolean
  disabled: boolean
  onToggle: (item: PickedIngredient) => void
}) {
  const [broken, setBroken] = useState(false)
  return (
    <button
      type="button"
      className="wl-picker-tile"
      aria-pressed={on}
      disabled={disabled}
      onClick={() => onToggle({ slug: item.slug, name: item.name })}
    >
      <span className="wl-picker-photo">
        {item.imageUrl && !broken ? (
          <img src={item.imageUrl} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
        ) : (
          <span className="wl-picker-mono" aria-hidden>
            {item.name.slice(0, 1)}
          </span>
        )}
        <span className="wl-picker-check" aria-hidden>
          <Check size={14} aria-hidden />
        </span>
      </span>
      <strong>{item.name}</strong>
      <small>{item.category.name}</small>
    </button>
  )
}

function pagePath({ query, category }: Pick<GridProps, 'query' | 'category'>, page: number) {
  return withParams('/ingredients', { q: query, category, page, size: PAGE_SIZE })
}
