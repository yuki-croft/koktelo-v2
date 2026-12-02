import { useId, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { PANTRY, PANTRY_GROUPS, pantryPhoto, type PantryItem } from '../data/pantry'

const ALL = '전체'

/**
 * 재료 선택 창 — 사진으로 알아보고 여러 개를 고른다 (iOS 검색 막대 + 분류 칩 + 사진 격자).
 * 고른 재료는 맨 위 "고른 재료" 줄에 모여 한 번에 빼거나 확인할 수 있다.
 */
export function IngredientPicker({
  selected,
  onChange,
}: {
  selected: readonly string[]
  onChange: (next: string[]) => void
}) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<string>(ALL)
  const searchId = useId()
  const q = query.trim()
  const shown = PANTRY.filter(
    (p) => (group === ALL || p.group === group) && (!q || p.name.includes(q) || p.en.toLowerCase().includes(q.toLowerCase())),
  )
  const count = (g: string) => (g === ALL ? PANTRY.length : PANTRY.filter((p) => p.group === g).length)
  function toggle(name: string) {
    onChange(selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name])
  }

  return (
    <div className="wl-picker">
      <label className="wl-picker-search" htmlFor={searchId}>
        <Search size={18} aria-hidden />
        <input
          id={searchId}
          type="search"
          value={query}
          placeholder="재료 이름 검색 (예: 럼, 라임, 진)"
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
        />
        {query && (
          <button type="button" className="wl-picker-clear" aria-label="검색어 지우기" onClick={() => setQuery('')}>
            <X size={14} aria-hidden />
          </button>
        )}
      </label>

      <div className="wl-picker-groups" role="group" aria-label="재료 분류">
        {[ALL, ...PANTRY_GROUPS].map((g) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>
            {group === g && <Check size={14} aria-hidden />}
            {g}
            {g === ALL && <span className="wl-picker-count">{count(g)}</span>}
          </button>
        ))}
      </div>

      {selected.length > 0 && (
        <div className="wl-picker-chosen" aria-label={`고른 재료 ${selected.length}개`} role="group">
          {selected.map((name) => (
            <button key={name} type="button" onClick={() => toggle(name)} aria-label={`${name} 빼기`}>
              {name}
              <X size={12} aria-hidden />
            </button>
          ))}
        </div>
      )}

      {shown.length ? (
        <ul className="wl-picker-grid" aria-label="재료">
          {shown.map((p) => (
            <li key={p.name}>
              <Tile item={p} on={selected.includes(p.name)} onToggle={() => toggle(p.name)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="wl-picker-empty" role="status">
          ‘{q}’와 맞는 재료가 없어요.
        </p>
      )}
    </div>
  )
}

function Tile({ item, on, onToggle }: { item: PantryItem; on: boolean; onToggle: () => void }) {
  const [broken, setBroken] = useState(false)
  return (
    <button type="button" className="wl-picker-tile" aria-pressed={on} onClick={onToggle}>
      <span className="wl-picker-photo">
        {broken ? (
          <span className="wl-picker-mono" aria-hidden>
            {item.name.slice(0, 1)}
          </span>
        ) : (
          <img src={pantryPhoto(item)} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
        )}
        <span className="wl-picker-check" aria-hidden>
          <Check size={13} strokeWidth={3} />
        </span>
      </span>
      <strong>{item.name}</strong>
      <small>{item.group}</small>
    </button>
  )
}
