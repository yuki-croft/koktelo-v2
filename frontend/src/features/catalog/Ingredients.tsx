import { useLayoutEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { FilterMenu } from '../../design/waterline/FilterMenu'
import { segment, withParams } from '../../shared/api/client'
import { useResource } from '../../shared/api/queries'
import type { CatalogFilters, Ingredient, Page } from '../../shared/api/types'
import { useDebounced, useListLocation } from '../../shared/location'
import { numberText } from '../../shared/text'
import { AsyncData, PageHeading, Paging, Photo, State } from '../../shared/ui'

export function Ingredients() {
  const { slug } = useParams()
  const { search } = useLocation()
  const { params, page, update, setPage } = useListLocation()
  const query = useDebounced(params.get('q')?.trim() ?? '')
  const categories = useResource<CatalogFilters>('/meta/filters')
  const ingredients = useResource<Page<Ingredient>>(
    withParams('/ingredients', {
      q: query,
      category: params.get('category'),
      page,
      size: 24,
    }),
  )

  return (
    <div className="ingredients-page">
      <div className="ingredients-heading">
        <PageHeading title="재료 진열장" description="한 잔을 이루는 재료를 살펴보세요." />
      </div>
      <section className="shelf" aria-label="재료 목록">
        <div className="shelf-controls">
          <label className="search-field">
            <Search size={18} aria-hidden />
            <input
              type="search"
              aria-label="재료 이름 검색"
              placeholder="재료 이름"
              value={params.get('q') ?? ''}
              onChange={(event) => update('q', event.target.value, true)}
            />
          </label>
          <FilterMenu
            label="재료 카테고리"
            value={params.get('category') ?? ''}
            options={[
              { value: '', label: '모든 재료' },
              ...(categories.data?.ingredientCategories.map(({ slug, name }) => ({
                value: slug,
                label: name,
              })) ?? []),
            ]}
            onChange={(next) => update('category', next)}
            disabled={!categories.data}
          />
          {categories.isError && (
            <button className="text-button" onClick={() => void categories.refetch()}>
              카테고리 다시 불러오기
            </button>
          )}
        </div>
        <AsyncData result={ingredients} label="재료를">
          {(data) => (
            <>
              <p className="result-total">재료 {numberText(data.totalElements)}종</p>
              {data.items.length ? (
                <ul className="shelf-grid">
                  {data.items.map((item) => (
                    <li key={item.slug}>
                      <Link
                        to={`/ingredients/${segment(item.slug)}${search}`}
                        aria-haspopup="dialog"
                      >
                        <Photo src={item.imageUrl} alt="" />
                        <strong>{item.name}</strong>
                        <small>{item.category.name}</small>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <State
                  title="조건에 맞는 재료가 없어요"
                  description="이름이나 카테고리를 바꿔 보세요."
                />
              )}
              <Paging page={data} onPage={setPage} />
            </>
          )}
        </AsyncData>
      </section>
      {slug && <IngredientDialog key={slug} slug={slug} />}
    </div>
  )
}

function IngredientDialog({ slug }: { slug: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const result = useResource<Ingredient>(`/ingredients/${segment(slug)}`)
  const { search } = useLocation()
  const navigate = useNavigate()

  useLayoutEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="ingredient-dialog"
      aria-labelledby="ingredient-dialog-title"
      onClose={() => void navigate(`/ingredients${search}`, { replace: true })}
    >
      <header>
        <h2 id="ingredient-dialog-title">{result.data?.name ?? '재료 정보'}</h2>
        <button
          type="button"
          className="icon-button button-glass"
          aria-label="재료 정보 닫기"
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
      </header>
      <AsyncData result={result} label="재료 정보를">
        {(item) => (
          <div className="ingredient-info">
            {item.imageUrl && <Photo src={item.imageUrl} alt={item.name} lazy={false} />}
            <p className="meta-label">
              {item.category.name}
              {item.nameEn ? ` · ${item.nameEn}` : ''}
            </p>
            {item.description && <p className="formatted-text">{item.description}</p>}
          </div>
        )}
      </AsyncData>
    </dialog>
  )
}
