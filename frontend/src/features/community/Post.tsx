import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Bookmark, Flag, Heart, Link2 } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource, useSession } from '../../shared/api/queries'
import type { Comment, Page, PostDetail } from '../../shared/api/types'
import { boards, dateText, numberText } from '../../shared/text'
import { AsyncData, FormError, Paging, Photo, State } from '../../shared/ui'

export function Post() {
  const { id = '' } = useParams()
  const path = `/posts/${segment(id)}`
  const result = useResource<PostDetail>(path)

  return (
    <div className="k-screen k-screen--post">
      <AsyncData result={result} label="게시글을">
        {(post) => <Article key={post.id} post={post} apiPath={path} />}
      </AsyncData>
    </div>
  )
}

function Article({ post, apiPath }: { post: PostDetail; apiPath: string }) {
  const user = useSession()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [reportOpen, setReportOpen] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const [notice, setNotice] = useState('')
  const action = useMutation({
    mutationFn: async (kind: 'like' | 'favorite' | 'publish' | 'delete') => {
      if (kind === 'like') {
        if (post.likedByMe) await api.delete(`${apiPath}/like`)
        else await api.put(`${apiPath}/like`)
      } else if (kind === 'favorite') {
        const favoritePath = `/me/favorites/recipes/${segment(post.id)}`
        if (post.isRecipeFavorite) await api.delete(favoritePath)
        else await api.put(favoritePath)
      } else if (kind === 'publish') {
        await api.put(`${apiPath}/catalog`)
      } else {
        await api.delete(apiPath)
      }
      return kind
    },
    onSuccess: async (kind) => {
      if (kind === 'delete') {
        void navigate('/', { replace: true })
        void invalidate('/posts', '/cocktails', '/me')
        return
      }
      await invalidate('/posts', '/cocktails', '/me')
      if (kind === 'publish') setNotice('유저 레시피 도감에 등록했어요.')
    },
  })

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareState('copied')
    } catch {
      setShareState('manual')
    }
  }

  function memberAction(callback: () => void) {
    if (!user.data) {
      void navigate(withParams('/login', { returnTo: pathname }))
      return
    }
    callback()
  }

  return (
    <>
      <Link className="wl-link-action" to={post.board === 'questions' ? '/?board=questions' : '/'}>
        ← 바 저널
      </Link>
      <div className={post.imageUrl ? 'wl-detail' : 'post-reading'}>
        {post.imageUrl && (
          <aside className="post-reading-photo">
            <Photo src={post.imageUrl} alt={post.title} className="wl-picture" lazy={false} />
          </aside>
        )}
        <div className="post-reading-copy">
          <article className="article-sheet">
            <header className="article-header">
              <span className="meta-label">{boards[post.board]}</span>
              <h1>{post.title}</h1>
              <p className="muted">
                {post.author.nickname} · {dateText(post.createdAt)}
              </p>
            </header>
            <div className="formatted-text">{post.body}</div>
            {post.recipe && (
              <section className="article-recipe">
                <h2>{post.recipe.name}</h2>
                <h3>재료</h3>
                <ul className="cocktail-ingredients">
                  {post.recipe.ingredients.map((ingredient, index) => (
                    <li key={`${ingredient.ingredientSlug}-${index}`}>
                      <Link to={`/ingredients/${segment(ingredient.ingredientSlug)}`}>
                        {ingredient.ingredientName ?? ingredient.ingredientSlug}
                      </Link>
                      <span>
                        {ingredient.amount} {ingredient.unit}
                      </span>
                    </li>
                  ))}
                </ul>
                <h3>조주법</h3>
                <ol className="recipe-steps">
                  {post.recipe.instructions.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </section>
            )}
            <div className="actions article-actions">
              <button
                className="button button-glass"
                type="button"
                disabled={action.isPending}
                aria-pressed={post.likedByMe}
                onClick={() => memberAction(() => action.mutate('like'))}
              >
                <Heart size={17} fill={post.likedByMe ? 'currentColor' : 'none'} aria-hidden />{' '}
                좋아요 {numberText(post.likeCount)}
              </button>
              {post.recipe && (
                <button
                  className="button button-glass"
                  type="button"
                  disabled={action.isPending}
                  aria-pressed={post.isRecipeFavorite}
                  onClick={() => memberAction(() => action.mutate('favorite'))}
                >
                  <Bookmark
                    size={17}
                    fill={post.isRecipeFavorite ? 'currentColor' : 'none'}
                    aria-hidden
                  />{' '}
                  즐겨찾기
                </button>
              )}
              <button className="button button-glass" type="button" onClick={() => void share()}>
                <Link2 size={17} aria-hidden /> {shareState === 'copied' ? '링크 복사됨' : '공유'}
              </button>
              <button
                className="button button-plain"
                type="button"
                aria-expanded={reportOpen}
                onClick={() => memberAction(() => setReportOpen(!reportOpen))}
              >
                <Flag size={16} aria-hidden /> 신고
              </button>
            </div>
            {shareState === 'manual' && (
              <label className="field">
                공유 링크
                <input
                  value={window.location.href}
                  readOnly
                  onFocus={(event) => event.currentTarget.select()}
                />
              </label>
            )}
            {reportOpen && (
              <ReportForm
                postId={post.id}
                onDone={() => {
                  setReportOpen(false)
                  setNotice('신고가 접수됐어요.')
                }}
              />
            )}
            {(post.canEdit || post.catalogSlug) && (
              <div className="management-line actions">
                {post.catalogSlug && (
                  <Link
                    to={`/cocktails/${segment(post.catalogSlug)}?source=community`}
                    className="button button-solid"
                  >
                    도감에서 보기
                  </Link>
                )}
                {post.canRegister && !post.catalogSlug && (
                  <button
                    type="button"
                    className="button button-solid"
                    disabled={action.isPending}
                    onClick={() => action.mutate('publish')}
                  >
                    도감에 등록
                  </button>
                )}
                {post.canEdit && (
                  <>
                    {post.recipe && !post.canRegister && !post.catalogSlug && (
                      <small className="muted">
                        재료와 조주법을 완성하면 도감에 등록할 수 있어요.
                      </small>
                    )}
                    <Link className="button button-glass" to={`${pathname}/edit`}>
                      수정
                    </Link>
                    <button
                      type="button"
                      className="button button-plain danger-text"
                      disabled={action.isPending}
                      onClick={() => {
                        if (window.confirm('이 게시글을 삭제할까요?')) action.mutate('delete')
                      }}
                    >
                      삭제
                    </button>
                  </>
                )}
              </div>
            )}
            {notice && (
              <p className="form-success" role="status">
                {notice}
              </p>
            )}
            <FormError error={action.error} />
          </article>
          <Comments apiPath={apiPath} canWrite={Boolean(user.data)} returnTo={pathname} />
        </div>
      </div>
    </>
  )
}

function ReportForm({ postId, onDone }: { postId: string; onDone: () => void }) {
  const mutation = useMutation({
    mutationFn: (reason: string) => api.post('/reports', { postId, reason }),
    onSuccess: onDone,
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reason = String(new FormData(event.currentTarget).get('reason')).trim()
    if (reason) mutation.mutate(reason)
  }
  return (
    <form onSubmit={submit} className="inline-form">
      <label className="field">
        신고 사유
        <textarea name="reason" rows={3} maxLength={500} required />
      </label>
      <button type="submit" className="button button-solid" disabled={mutation.isPending}>
        신고 보내기
      </button>
      <FormError error={mutation.error} />
    </form>
  )
}

function Comments({
  apiPath,
  canWrite,
  returnTo,
}: {
  apiPath: string
  canWrite: boolean
  returnTo: string
}) {
  const [page, setPage] = useState(0)
  const [body, setBody] = useState('')
  const path = `${apiPath}/comments`
  const result = useResource<Page<Comment>>(withParams(path, { page, size: 20 }))
  const mutation = useMutation({
    mutationFn: (text: string) => api.post(path, { body: text }),
    onSuccess: () => {
      setBody('')
      setPage(0)
      return invalidate('/posts')
    },
  })

  return (
    <section className="thread-panel">
      <h2>댓글{result.data ? ` ${numberText(result.data.totalElements)}` : ''}</h2>
      <AsyncData result={result} label="댓글을">
        {(data) =>
          data.items.length ? (
            <>
              <ul className="thread-list">
                {data.items.map((comment) => (
                  <li key={comment.id}>
                    <strong>{comment.author.nickname}</strong>
                    <time dateTime={comment.createdAt}>{dateText(comment.createdAt)}</time>
                    <p className="formatted-text">{comment.body}</p>
                  </li>
                ))}
              </ul>
              <Paging page={data} onPage={setPage} />
            </>
          ) : (
            <State title="아직 댓글이 없어요" />
          )
        }
      </AsyncData>
      {canWrite ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (body.trim()) mutation.mutate(body.trim())
          }}
          className="inline-form"
        >
          <label className="field">
            댓글 쓰기
            <textarea
              rows={3}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={1000}
              required
            />
          </label>
          <button
            type="submit"
            className="button button-solid"
            disabled={mutation.isPending || !body.trim()}
          >
            댓글 등록
          </button>
          <FormError error={mutation.error} />
        </form>
      ) : (
        <Link className="button button-glass" to={withParams('/login', { returnTo })}>
          로그인하고 댓글 쓰기
        </Link>
      )}
    </section>
  )
}
