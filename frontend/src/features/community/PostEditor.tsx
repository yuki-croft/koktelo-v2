import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Glass } from '../../design/glass/Glass'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource } from '../../shared/api/queries'
import type {
  Board,
  CatalogFilters,
  Ingredient,
  ManagedBoard,
  Page,
  PostDetail,
  PostInput,
  RecipeInput,
} from '../../shared/api/types'
import { boards } from '../../shared/text'
import { useDebounced } from '../../shared/location'
import { AsyncData, FormError, SelectField, State } from '../../shared/ui'

export function PostEditor() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const original = useResource<PostDetail>(`/posts/${segment(id ?? '')}`, Boolean(id))
  if (!id)
    return <Editor initialBoard={params.get('board') === 'questions' ? 'questions' : 'recipes'} />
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

type RecipeLine = RecipeInput['ingredients'][number] & {
  key: string
  ingredientName?: string
}

const getText = (data: FormData, key: string) => String(data.get(key) ?? '').trim()
const emptyLine = (): RecipeLine => ({
  key: crypto.randomUUID(),
  ingredientSlug: '',
  amount: 0,
  unit: 'ml',
})

function Editor({ initialBoard, original }: { initialBoard: Board; original?: PostDetail }) {
  const [board, setBoard] = useState(initialBoard)
  const [category, setCategory] = useState(original?.recipe?.categorySlug ?? '')
  const [lines, setLines] = useState<RecipeLine[]>(
    () =>
      original?.recipe?.ingredients.map((item) => ({
        ...item,
        key: crypto.randomUUID(),
      })) ?? [emptyLine()],
  )
  const [dropPhoto, setDropPhoto] = useState(false)
  const [validation, setValidation] = useState('')
  const navigate = useNavigate()
  const meta = useResource<CatalogFilters>('/meta/filters', board === 'recipes')
  const boardConfig = useResource<ManagedBoard[]>('/boards')
  const availableBoards = boardConfig.data ?? [
    { key: 'recipes' as const, name: boards.recipes, enabled: true },
    { key: 'questions' as const, name: boards.questions, enabled: true },
  ]
  const boardOpen = availableBoards.some((item) => item.key === board && item.enabled)
  const mutation = useMutation({
    mutationFn: async ({ payload, photo }: { payload: PostInput; photo: File | null }) => {
      let imageMediaId = payload.imageMediaId
      if (photo?.size) {
        const upload = new FormData()
        upload.append('image', photo)
        const uploaded = await api.post<{ mediaId: string }>('/uploads', upload)
        imageMediaId = uploaded.mediaId
      }
      const body = { ...payload, imageMediaId }
      return original
        ? api.patch<{ id: string }>(`/posts/${segment(original.id)}`, body)
        : api.post<{ id: string }>('/posts', body)
    },
    onSuccess: async ({ id }) => {
      await invalidate('/posts', '/cocktails', '/me')
      void navigate(`/community/posts/${segment(id)}`, { replace: true })
    },
  })

  function updateLine(key: string, values: Partial<RecipeLine>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...values } : line)))
    setValidation('')
  }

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
    if (board === 'recipes') {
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
    if (photo instanceof File && photo.size > 5 * 1024 * 1024) {
      setValidation('이미지는 5MB 이하로 올려 주세요.')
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
        <h1>{original ? '게시글 수정' : '바 저널에 글쓰기'}</h1>
        <Link className="wl-link-action" to="/">
          바 저널 ↗
        </Link>
      </div>
      <div className="wl-desk">
        <aside>
          <small>바 저널</small>
          <h2>{original?.title ?? '새 기록'}</h2>
          <p>{boards[board]}</p>
        </aside>
        <form onSubmit={submit}>
          <label className="field">
            게시판
            <SelectField
              value={board}
              disabled={Boolean(original)}
              onChange={(event) =>
                setBoard(event.target.value === 'questions' ? 'questions' : 'recipes')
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
          {board === 'recipes' && (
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
                  도수 <small>선택 · %</small>
                  <input
                    name="abv"
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    defaultValue={original?.recipe?.abv ?? ''}
                  />
                </label>
              </div>
              <div className="form-list-heading">
                <h3>재료와 분량</h3>
                <button
                  type="button"
                  className="button button-glass button-small"
                  onClick={() => setLines([...lines, emptyLine()])}
                >
                  <Plus size={16} aria-hidden />
                  재료 추가
                </button>
              </div>
              {lines.map((line, index) => (
                <div className="recipe-line" key={line.key}>
                  <IngredientLookup
                    index={index}
                    line={line}
                    onSelect={(item) =>
                      updateLine(line.key, {
                        ingredientSlug: item.slug,
                        ingredientName: item.name,
                      })
                    }
                    onClear={() =>
                      updateLine(line.key, {
                        ingredientSlug: '',
                        ingredientName: undefined,
                      })
                    }
                  />
                  <label className="field">
                    분량
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      required
                      value={line.amount || ''}
                      onChange={(event) =>
                        updateLine(line.key, {
                          amount: Number(event.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    단위
                    <input
                      required
                      value={line.unit}
                      maxLength={12}
                      onChange={(event) => updateLine(line.key, { unit: event.target.value })}
                    />
                  </label>
                  <button
                    className="icon-button button-glass"
                    type="button"
                    disabled={lines.length === 1}
                    aria-label={`재료 ${index + 1} 삭제`}
                    onClick={() => setLines(lines.filter((item) => item.key !== line.key))}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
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
              disabled={!boardOpen || mutation.isPending || (board === 'recipes' && !meta.data)}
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

function IngredientLookup({
  index,
  line,
  onSelect,
  onClear,
}: {
  index: number
  line: RecipeLine
  onSelect: (item: Ingredient) => void
  onClear: () => void
}) {
  const [search, setSearch] = useState('')
  const query = useDebounced(search.trim())
  const result = useResource<Page<Ingredient>>(
    withParams('/ingredients', { q: query, size: 6 }),
    Boolean(query && !line.ingredientSlug),
  )

  return (
    <div className="ingredient-lookup">
      <label className="field">
        재료 {index + 1}
        <input
          value={line.ingredientSlug ? (line.ingredientName ?? line.ingredientSlug) : search}
          onChange={(event) => {
            onClear()
            setSearch(event.target.value)
          }}
          placeholder="재료 이름"
        />
      </label>
      {!line.ingredientSlug && query && (
        <div className="lookup-results" aria-live="polite">
          {result.data?.items.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => {
                setSearch('')
                onSelect(item)
              }}
            >
              {item.name}
            </button>
          ))}
          {result.data?.items.length === 0 && <span>검색 결과 없음</span>}
          {result.isError && (
            <button type="button" onClick={() => void result.refetch()}>
              다시 불러오기
            </button>
          )}
          {result.isPending && <span>재료 찾는 중</span>}
        </div>
      )}
    </div>
  )
}
