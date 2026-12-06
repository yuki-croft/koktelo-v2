import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Glass } from '../../design/glass/Glass'
import { segment } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import type {
  Board,
  CatalogFilters,
  PostDetail,
  RecipeInput,
} from '../../shared/api/types'
import { boardName, isRecipeBoard, useBoards } from '../../shared/boards'
import { AsyncData, FormError, SelectField, State } from '../../shared/ui'
import { RecipeIngredients } from './RecipeIngredients'
import type { RecipeLine } from './recipeLines'
import { MAX_SOURCE_BYTES } from '../../shared/image/shrinkPlan'
import { useSavePost } from './useSavePost'

export function PostEditor() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const original = useResource<PostDetail>(`/posts/${segment(id ?? '')}`, Boolean(id))
  if (!id)
    return <Editor initialBoard={params.get('board') ?? ''} />
  return (
    <div>
      <AsyncData result={original} label="게시글을">
        {(post) =>
          post.canEdit ? (
            <Editor key={post.id} original={post} initialBoard={post.board} />
          ) : (
            <State
              kind="error"
              title="수정 권한이 없어요"
              action={
                <Link className="button button-glass" to={`/community/posts/${segment(id)}`}>
                  글로 돌아가기
                </Link>
              }
            />
          )
        }
      </AsyncData>
    </div>
  )
}

const getText = (data: FormData, key: string) => String(data.get(key) ?? '').trim()

function Editor({ initialBoard, original }: { initialBoard: Board; original?: PostDetail }) {
  const { list: boardList } = useBoards()
  const availableBoards = boardList
  const [chosenBoard, setBoard] = useState(initialBoard)
  const board =
    availableBoards.find((item) => item.key === chosenBoard)?.key ??
    availableBoards.find((item) => item.enabled)?.key ??
    chosenBoard
  const recipeBoard = isRecipeBoard(availableBoards, board)
  const [category, setCategory] = useState(original?.recipe?.categorySlug ?? '')
  const [lines, setLines] = useState<RecipeLine[]>(
    () =>
      original?.recipe?.ingredients.map((item) => ({
        ...item,
        key: crypto.randomUUID(),
      })) ?? [],
  )
  const [dropPhoto, setDropPhoto] = useState(false)
  const [validation, setValidation] = useState('')
  const meta = useResource<CatalogFilters>('/meta/filters', recipeBoard)
  const boardOpen = availableBoards.some((item) => item.key === board && item.enabled)
  const mutation = useSavePost(original)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const title = getText(data, 'title')
    const body = getText(data, 'body')
    let recipe: RecipeInput | null = null
    if (!title || !body) {
      setValidation('제목과 본문을 입력해 주세요.')
      return
    }
    if (recipeBoard) {
      const instructions = getText(data, 'instructions')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      const name = getText(data, 'name')
      const categorySlug = getText(data, 'category')
      if (
        !name ||
        !categorySlug ||
        !instructions.length ||
        !lines.length ||
        lines.some(
          ({ ingredientSlug, amount, unit }) => !ingredientSlug || amount <= 0 || !unit.trim(),
        )
      ) {
        setValidation('칵테일 이름, 카테고리, 재료·분량·단위, 조주법을 모두 입력해 주세요.')
        return
      }
      const abv = getText(data, 'abv')
      recipe = {
        name,
        categorySlug,
        abv: abv ? Number(abv) : null,
        ingredients: lines.map(({ ingredientSlug, amount, unit }) => ({
          ingredientSlug,
          amount,
          unit: unit.trim(),
        })),
        instructions,
      }
    }
    const photo = data.get('photo')
    // 올리기 전에 1MB 이하로 줄이므로(1-Pager 020 §5) 원본은 20MB까지 받는다
    if (photo instanceof File && photo.size > MAX_SOURCE_BYTES) {
      setValidation('이미지는 20MB 이하로 골라 주세요.')
      return
    }
    setValidation('')
    mutation.mutate({
      payload: {
        board,
        title,
        body,
        imageMediaId: dropPhoto ? null : (original?.imageMediaId ?? null),
        recipe,
      },
      photo: photo instanceof File ? photo : null,
    })
  }

  return (
    <div className="k-screen k-screen--write">
      <div className="wl-sectionhead">
        <h1>{original ? '게시글 수정' : '커뮤니티에 글쓰기'}</h1>
      </div>
      <div className="wl-desk">
        <aside>
          <small>Koktelo Community</small>
          <h2>{original?.title ?? '새 기록'}</h2>
          <p>{boardName(availableBoards, board)}</p>
        </aside>
        <form onSubmit={submit}>
          <label className="field">
            게시판
            <SelectField
              value={board}
              disabled={Boolean(original)}
              onChange={(event) =>
                setBoard(event.target.value)
              }
            >
              {availableBoards.map((item) => (
                <option key={item.key} value={item.key} disabled={!item.enabled}>
                  {item.name}
                  {!item.enabled ? ' · 현재 닫힘' : ''}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="field">
            제목
            <input name="title" defaultValue={original?.title} required maxLength={120} />
          </label>
          <label className="field">
            본문
            <textarea
              name="body"
              defaultValue={original?.body}
              required
              rows={7}
              maxLength={8000}
            />
          </label>
          <label className="field">
            사진 <small>선택 · 5MB 이하</small>
            <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          </label>
          {original?.imageUrl && (
            <label className="check-field">
              <input
                type="checkbox"
                checked={dropPhoto}
                onChange={(event) => setDropPhoto(event.target.checked)}
              />{' '}
              기존 사진 삭제
            </label>
          )}
          {recipeBoard && (
            <fieldset className="form-section">
              <legend>레시피</legend>
              <label className="field">
                칵테일 이름
                <input name="name" defaultValue={original?.recipe?.name} required maxLength={80} />
              </label>
              <div className="form-columns">
                <label className="field">
                  카테고리
                  <SelectField
                    name="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    required
                  >
                    <option value="">
                      {meta.isPending ? '카테고리 불러오는 중' : '카테고리 선택'}
                    </option>
                    {meta.data?.categories.map((category) => (
                      <option key={category.slug} value={category.slug}>
                        {category.name}
                      </option>
                    ))}
                  </SelectField>
                  {meta.isError && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => void meta.refetch()}
                    >
                      카테고리 다시 불러오기
                    </button>
                  )}
                </label>
                <label className="field">
                  도수 <small>% · 비워 두면 재료와 분량으로 자동 계산해요</small>
                  <input
                    name="abv"
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    placeholder="자동 계산"
                    defaultValue={original?.recipe?.abvEstimated ? '' : (original?.recipe?.abv ?? '')}
                  />
                </label>
              </div>
              <RecipeIngredients
                lines={lines}
                onChange={(next) => {
                  setLines(next)
                  setValidation('')
                }}
              />
              <label className="field">
                조주법 <small>줄마다 한 단계</small>
                <textarea
                  name="instructions"
                  rows={5}
                  required
                  maxLength={4000}
                  defaultValue={original?.recipe?.instructions.join('\n')}
                />
              </label>
            </fieldset>
          )}
          {validation && (
            <p className="form-error" role="alert">
              {validation}
            </p>
          )}
          <FormError error={mutation.error} />
          {!boardOpen && <p className="muted">현재 이 게시판에는 글을 올릴 수 없어요.</p>}
          <div className="actions">
            <Glass
              as="button"
              variant="action"
              className="wl-action"
              type="submit"
              disabled={!boardOpen || mutation.isPending || (recipeBoard && !meta.data)}
            >
              {mutation.isPending ? '저장 중' : original ? '수정 저장' : '게시글 올리기'}
            </Glass>
            <Link
              className="button button-glass"
              to={original ? `/community/posts/${segment(original.id)}` : '/'}
            >
              취소
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
