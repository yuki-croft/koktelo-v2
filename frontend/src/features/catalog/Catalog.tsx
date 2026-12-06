import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ArrowUpRight, Bookmark, Search } from '../../shared/icons'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import catalogCover from '../../assets/reference-mojito.jpg'
import { coverImage } from './coverImage'
import { Glass } from '../../design/glass/Glass'
import { FilterMenu } from '../../design/waterline/FilterMenu'
import { WaterlineNav } from '../../design/waterline/WaterlineNav'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource, useSession } from '../../shared/api/queries'
import type {
  CatalogFilters,
  CocktailDetail,
  CocktailSummary,
  Page,
  Source,
} from '../../shared/api/types'
import { useDebounced, useListLocation } from '../../shared/location'
import { ABV_ESTIMATE_NOTE, abvText, numberText } from '../../shared/text'
import { AsyncData, FormError, Paging, Photo, State } from '../../shared/ui'
import { SearchInput } from '../../shared/SearchInput'

const strengths = [
  { key: 'all', label: '모든 도수' },
  { key: 'zero', label: '무알코올', min: 0, max: 0 },
  {
    key: 'light',
    label: '0% 초과–10% 미만',
    minExclusive: 0,
    maxExclusive: 10,
  },
  { key: 'medium', label: '10–20% 미만', min: 10, maxExclusive: 20 },
  { key: 'strong', label: '20% 이상', min: 20 },
]

type Strength = (typeof strengths)[number]
type Update = (key: string, value: string, replace?: boolean) => void

export function Catalog() {
  const { slug } = useParams()
  const { search } = useLocation()
  const { params, page, update, setPage } = useListLocation()
  const source: Source = params.get('source') === 'community' ? 'community' : 'official'
  const query = useDebounced(params.get('q')?.trim() ?? '')
  const strength = strengths.find((item) => item.key === params.get('strength')) ?? strengths[0]!
  // 커서를 올리거나(키보드로 고른) 레시피의 사진을 왼쪽 큰 사진에 보여 준다
  const [previewSlug, setPreviewSlug] = useState<string | null>(null)
  const result = useResource<Page<CocktailSummary>>(
    withParams('/cocktails', {
      source,
      q: query,
      category: params.get('category'),
      abvMin: strength.min,
      abvMax: strength.max,
      abvMinExclusive: strength.minExclusive,
      abvMaxExclusive: strength.maxExclusive,
      page,
      size: 20,
    }),
    !slug,
  )

  if (slug) {
    return (
      <div className="k-screen k-screen--detail">
        <Link className="wl-link-action" to={`/cocktails${search}`}>
          ← 칵테일 도감
        </Link>
        <CocktailView slug={slug} />
      </div>
    )
  }

  const items = result.data?.items ?? []
  const cover = coverImage(items, previewSlug, catalogCover)
  return (
    <div className="k-screen k-screen--cocktails">
      <CatalogHeading source={source} />
      <div className="wl-catalog">
        <aside aria-hidden>
          <Photo key={cover} src={cover} className="wl-picture wl-cover-swap" alt="" lazy={false} />
        </aside>
        <section aria-label="칵테일 목록">
          <CatalogTools strength={strength} total={result.data?.totalElements} update={update} />
          <AsyncData result={result} label="칵테일 목록을">
            {(data) => (
              <>
                {data.items.length ? (
                  <DrinkList items={data.items} search={search} onPreview={setPreviewSlug} />
                ) : (
                  <State
                    title="조건에 맞는 칵테일이 없어요"
                    description="검색어나 필터를 바꿔 보세요."
                  />
                )}
                <Paging page={data} onPage={setPage} />
              </>
            )}
          </AsyncData>
        </section>
      </div>
    </div>
  )
}

function CatalogHeading({ source }: { source: Source }) {
  return (
    <div className="wl-sectionhead">
      <h1>칵테일 도감</h1>
      <WaterlineNav activeKey={source} appearance="dock" className="wl-choice" aria-label="도감 종류">
        <Link aria-current={source === 'official' ? 'page' : undefined} to="/cocktails">
          <span className="wl-nav-label">공식 도감</span>
        </Link>
        <Link aria-current={source === 'community' ? 'page' : undefined} to="/cocktails?source=community">
          <span className="wl-nav-label">유저 레시피</span>
        </Link>
      </WaterlineNav>
    </div>
  )
}

type ToolsProps = { strength: Strength; total: number | undefined; update: Update }

function CatalogTools({ strength, total, update }: ToolsProps) {
  const { params } = useListLocation()
  const filters = useResource<CatalogFilters>('/meta/filters')
  return (
    <div className="wl-catalog-tools">
      <Glass variant="dock" refract={false} className="wl-rail wl-catalog-search" role="group" aria-label="도감 검색">
        <Search size={18} aria-hidden />
        <SearchInput
          aria-label="칵테일 이름 또는 재료 검색"
          placeholder="이름으로 찾기"
          value={params.get('q') ?? ''}
          onSearch={(next) => update('q', next, true)}
        />
      </Glass>
      <div className="wl-catalog-filters" role="group" aria-label="도감 필터">
        <FilterMenu
          label="카테고리"
          value={params.get('category') ?? ''}
          options={[
            { value: '', label: '전체' },
            ...(filters.data?.categories.map(({ slug, name }) => ({ value: slug, label: name })) ?? []),
          ]}
          onChange={(next) => update('category', next)}
          disabled={!filters.data}
        />
        <FilterMenu
          label="도수"
          value={strength.key}
          options={strengths.map(({ key, label }) => ({ value: key, label: key === 'all' ? '전체' : label }))}
          onChange={(next) => update('strength', next === 'all' ? '' : next)}
        />
        {total !== undefined && <small role="status">{numberText(total)}잔</small>}
      </div>
      {filters.isError && (
        <button className="wl-filter-retry" type="button" onClick={() => void filters.refetch()}>
          카테고리 다시 불러오기
        </button>
      )}
    </div>
  )
}

type DrinkListProps = { items: CocktailSummary[]; search: string; onPreview: (slug: string) => void }

function DrinkList({ items, search, onPreview }: DrinkListProps) {
  return (
    <ul className="wl-drink-list">
      {items.map((item) => (
        <li
          className="wl-row"
          key={item.slug}
          onPointerEnter={() => onPreview(item.slug)}
          onFocus={() => onPreview(item.slug)}
        >
          <Photo src={item.imageUrl} alt="" className="wl-row-photo" />
          <Link className="wl-row-link" to={`/cocktails/${segment(item.slug)}${search}`}>
            <strong>{item.name}</strong>
            {item.nameEn && <small>{item.nameEn}</small>}
          </Link>
          <span className="wl-row-meta">
            {item.category?.name}
            {item.category && item.abv !== null ? ' · ' : ''}
            {item.abv !== null ? abvText(item.abv, item.abvEstimated) : ''}
            {item.isFavorite && <Bookmark size={13} fill="currentColor" aria-label="즐겨찾기" />}
            <ArrowUpRight size={12} aria-hidden />
          </span>
        </li>
      ))}
    </ul>
  )
}

function CocktailView({ slug }: { slug: string }) {
  const detail = useResource<CocktailDetail>(`/cocktails/${segment(slug)}`)
  return (
    <AsyncData result={detail} label="칵테일을">
      {(cocktail) => <CocktailRecipe key={slug} cocktail={cocktail} />}
    </AsyncData>
  )
}

function CocktailRecipe({ cocktail }: { cocktail: CocktailDetail }) {
  const user = useSession()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const mutation = useMutation({
    mutationFn: () => {
      const path = cocktail.recipePostId
        ? `/me/favorites/recipes/${segment(cocktail.recipePostId)}`
        : `/me/favorites/${segment(cocktail.slug)}`
      return cocktail.isFavorite ? api.delete(path) : api.put(path)
    },
    onSuccess: () => invalidate('/cocktails', '/posts', '/me/favorites'),
  })
  return (
    <div className="wl-detail">
      <aside>
        <Photo src={cocktail.imageUrl} className="wl-picture" alt={cocktail.name} lazy={false} />
        <Glass
          as="button"
          variant="control"
          className="wl-bookmark"
          type="button"
          aria-label={cocktail.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
          aria-pressed={cocktail.isFavorite}
          disabled={mutation.isPending}
          onClick={() => {
            if (user.data) mutation.mutate()
            else void navigate(withParams('/login', { returnTo: pathname + search }))
          }}
        >
          <Bookmark size={22} fill={cocktail.isFavorite ? 'currentColor' : 'none'} />
        </Glass>
      </aside>
      <article>
        <small>
          {cocktail.source === 'community' ? '유저 레시피' : '공식 도감'}
          {cocktail.category ? ` · ${cocktail.category.name}` : ''}
          {cocktail.abv !== null ? ` · ${abvText(cocktail.abv, cocktail.abvEstimated)}` : ''}
        </small>
        <h1>{cocktail.name}</h1>
        {cocktail.nameEn && <i>{cocktail.nameEn}</i>}
        {cocktail.description && <p className="formatted-text">{cocktail.description}</p>}
        {cocktail.abv !== null && cocktail.abvEstimated && <small>{ABV_ESTIMATE_NOTE}</small>}
        <FormError error={mutation.error} />
        <h2>재료</h2>
        <dl className="wl-recipe-ingredients">
          {cocktail.ingredients.map(({ ingredient, measure }, index) => (
            <div key={`${ingredient.slug}-${index}`}>
              <dt>
                <span>
                  <Photo src={ingredient.imageUrl} alt="" />
                  {ingredient.name}
                </span>
              </dt>
              <dd>{measure}</dd>
            </div>
          ))}
        </dl>
        <h2>조주법</h2>
        <ol>
          {cocktail.instructions.map((instruction, index) => (
            <li key={index}>{instruction}</li>
          ))}
        </ol>
        {cocktail.recipePostId && (
          <Link
            className="button button-glass"
            to={`/community/posts/${segment(cocktail.recipePostId)}`}
          >
            원본 게시글 보기
          </Link>
        )}
      </article>
    </div>
  )
}
