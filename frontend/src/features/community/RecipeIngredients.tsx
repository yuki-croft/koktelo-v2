import { useState } from 'react'
import { Plus, X } from '../../shared/icons'
import { IngredientPicker } from './IngredientPicker'
import { mergeRecipeLines, pickedFromLines, type RecipeLine } from './recipeLines'

/** 레시피의 "재료와 분량" — 재료는 선택 시트로 고르고, 줄마다 분량 · 단위만 적는다 */
export function RecipeIngredients({
  lines,
  onChange,
}: {
  lines: RecipeLine[]
  onChange: (next: RecipeLine[]) => void
}) {
  const [picking, setPicking] = useState(false)
  const update = (key: string, values: Partial<RecipeLine>) =>
    onChange(lines.map((line) => (line.key === key ? { ...line, ...values } : line)))

  return (
    <>
      <div className="form-list-heading">
        <h3>재료와 분량</h3>
        <button
          type="button"
          className="button button-glass button-small"
          aria-haspopup="dialog"
          onClick={() => setPicking(true)}
        >
          <Plus size={18} aria-hidden />
          {lines.length ? '재료 고르기' : '재료 추가'}
        </button>
      </div>
      {lines.length === 0 && (
        <p className="muted recipe-empty">‘재료 추가’를 눌러 재료 화면에서 골라 주세요.</p>
      )}
      {lines.map((line, index) => (
        <RecipeLineRow
          key={line.key}
          line={line}
          index={index}
          onUpdate={(values) => update(line.key, values)}
          onRemove={() => onChange(lines.filter((item) => item.key !== line.key))}
        />
      ))}
      {picking && (
        <IngredientPicker
          initial={pickedFromLines(lines)}
          onConfirm={(picked) => onChange(mergeRecipeLines(lines, picked, () => crypto.randomUUID()))}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}

function RecipeLineRow({
  line,
  index,
  onUpdate,
  onRemove,
}: {
  line: RecipeLine
  index: number
  onUpdate: (values: Partial<RecipeLine>) => void
  onRemove: () => void
}) {
  return (
    <div className="recipe-line">
      <p className="recipe-line-name">
        <small>재료 {index + 1}</small>
        <strong>{line.ingredientName ?? line.ingredientSlug}</strong>
      </p>
      <label className="field">
        분량
        <input
          type="number"
          min="0.01"
          step="any"
          required
          value={line.amount || ''}
          onChange={(event) => onUpdate({ amount: Number(event.target.value) })}
        />
      </label>
      <label className="field">
        단위
        <input
          required
          value={line.unit}
          maxLength={12}
          onChange={(event) => onUpdate({ unit: event.target.value })}
        />
      </label>
      <button
        className="icon-button button-glass"
        type="button"
        aria-label={`${line.ingredientName ?? line.ingredientSlug} 빼기`}
        onClick={onRemove}
      >
        <X size={18} aria-hidden />
      </button>
    </div>
  )
}
