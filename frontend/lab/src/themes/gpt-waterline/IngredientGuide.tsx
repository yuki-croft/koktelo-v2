import {
  Fragment,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Info, X } from 'lucide-react'
import { IngredientGuideContext, ingredientMatches, ingredientNote } from './ingredients'

export function IngredientGuide({ children }: { children: ReactNode }) {
  const [name, setName] = useState<string | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const note = name === null ? null : ingredientNote(name)

  useLayoutEffect(() => {
    const popup = dialog.current
    if (name !== null && popup && !popup.open) popup.showModal()
  }, [name])

  return (
    <IngredientGuideContext value={setName}>
      {children}
      {name !== null && (
        <dialog
          ref={dialog}
          className="wl-ingredient-dialog"
          aria-labelledby={heading}
          onClose={() => setName(null)}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            if (
              event.target === event.currentTarget &&
              (event.clientX < box.left ||
                event.clientX > box.right ||
                event.clientY < box.top ||
                event.clientY > box.bottom)
            )
              event.currentTarget.close()
          }}
        >
          <header>
            <div>
              <small>{note?.kind ?? '재료'}</small>
              <h2 id={heading}>{note?.name ?? name}</h2>
            </div>
            <button
              type="button"
              aria-label="재료 설명 닫기"
              onClick={() => dialog.current?.close()}
            >
              <X size={19} aria-hidden />
            </button>
          </header>
          {note ? (
            <dl>
              <div>
                <dt>맛과 향</dt>
                <dd>{note.taste}</dd>
              </div>
              <div>
                <dt>칵테일에서</dt>
                <dd>{note.use}</dd>
              </div>
            </dl>
          ) : (
            <p>이 재료의 설명은 아직 준비되지 않았어요.</p>
          )}
        </dialog>
      )}
    </IngredientGuideContext>
  )
}

export function IngredientName({ name, inline = false }: { name: string; inline?: boolean }) {
  const explain = useContext(IngredientGuideContext)
  return (
    <button
      type="button"
      className="wl-ingredient-name"
      data-inline={inline || undefined}
      aria-haspopup="dialog"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true })
        explain(name)
      }}
    >
      {name}
      {!inline && <Info className="wl-ingredient-mark" aria-hidden />}
    </button>
  )
}

export function IngredientText({ children }: { children: string }) {
  let end = 0
  const parts: ReactNode[] = []
  for (const { 0: name, index } of ingredientMatches(children)) {
    const plain = children.slice(end, index)
    end = index + name.length
    parts.push(
      <Fragment key={index}>
        {plain}
        <IngredientName name={name} inline />
      </Fragment>,
    )
  }
  return (
    <>
      {parts}
      {children.slice(end)}
    </>
  )
}
