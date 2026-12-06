import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { WaterlineNav } from '../../design/waterline/WaterlineNav'
import { authApi, segment, withParams } from '../../shared/api/client'
import { replaceSession, useResource, useSession } from '../../shared/api/queries'
import type { FavoriteSummary, Me, Page, PostSummary } from '../../shared/api/types'
import { BookOpen, Heart, Settings, Shield } from '../../shared/icons'
import { useListLocation } from '../../shared/location'
import { dateText } from '../../shared/text'
import { AsyncData, FormError, Paging, Photo, State } from '../../shared/ui'

/** 마이: 즐겨찾기 · 내 게시글 · 설정 · 로그아웃 */

type View = 'favorites' | 'posts'
type PageProps = { page: number; setPage: (page: number) => void }

export function MyPage() {
  const user = useSession().data
  const { params, page, update, setPage } = useListLocation()
  const view: View = params.get('view') === 'posts' ? 'posts' : 'favorites'
  const navigate = useNavigate()
  const logout = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      void navigate('/', { replace: true })
      return replaceSession(null)
    },
  })

  if (!user) return null
  return (
    <div className="k-screen k-screen--me">
      <ProfileHeader user={user} view={view} onView={(next) => update('view', next === 'posts' ? 'posts' : '')} />
      <div className="profile-tools">
        <Link to="/settings">
          <Settings size={18} aria-hidden />
          설정
        </Link>
        {user.role !== 'member' && (
          <Link to="/admin/support">
            <Shield size={18} aria-hidden />
            관리자
          </Link>
        )}
      </div>
      <section className="profile-collection" aria-label="내 활동">
        {view === 'favorites' ? <FavoriteList page={page} setPage={setPage} /> : <MyPosts page={page} setPage={setPage} />}
      </section>
      <button type="button" className="button button-plain" disabled={logout.isPending} onClick={() => logout.mutate()}>
        로그아웃
      </button>
      <FormError error={logout.error} />
    </div>
  )
}

function ProfileHeader({ user, view, onView }: { user: Me; view: View; onView: (view: View) => void }) {
  return (
    <header className="wl-profile">
      <small>내 바</small>
      <div>
        <h1>{user.nickname}</h1>
        <p>{user.email}</p>
      </div>
      <WaterlineNav activeKey={view} appearance="dock" className="wl-choice" aria-label="마이 보기">
        <button
          type="button"
          aria-current={view === 'favorites' || undefined}
          aria-pressed={view === 'favorites'}
          onClick={() => onView('favorites')}
        >
          <Heart size={16} aria-hidden /> <span className="wl-nav-label">즐겨찾기</span>
        </button>
        <button
          type="button"
          aria-current={view === 'posts' || undefined}
          aria-pressed={view === 'posts'}
          onClick={() => onView('posts')}
        >
          <BookOpen size={16} aria-hidden /> <span className="wl-nav-label">내 게시글</span>
        </button>
      </WaterlineNav>
    </header>
  )
}

function FavoriteList({ page, setPage }: PageProps) {
  const favorites = useResource<Page<FavoriteSummary>>(withParams('/me/favorites', { page, size: 12 }))
  return (
    <AsyncData result={favorites} label="즐겨찾기를">
      {(data) => (
        <>
          {data.items.length ? (
            <ul className="favorite-list">
              {data.items.map((item) => (
                <FavoriteCard
                  key={item.kind === 'cocktail' ? `cocktail:${item.slug}` : `recipe:${item.postId}`}
                  item={item}
                />
              ))}
            </ul>
          ) : (
            <State
              title="아직 즐겨찾기가 없어요"
              description="도감에서 마음에 드는 칵테일의 북마크를 눌러 모아 보세요."
            />
          )}
          <Paging page={data} onPage={setPage} />
        </>
      )}
    </AsyncData>
  )
}

function MyPosts({ page, setPage }: PageProps) {
  const posts = useResource<Page<PostSummary>>(withParams('/me/posts', { page, size: 12 }))
  return (
    <AsyncData result={posts} label="게시글을">
      {(data) => (
        <>
          {data.items.length ? (
            <ul className="record-list">
              {data.items.map((post) => (
                <li key={post.id}>
                  <Link to={`/community/posts/${segment(post.id)}`}>
                    <strong>{post.title}</strong>
                    <small>
                      {dateText(post.createdAt)}
                      {post.catalogSlug ? ' · 유저 도감 등록' : ''}
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <State title="아직 작성한 글이 없어요" />
          )}
          <Paging page={data} onPage={setPage} />
        </>
      )}
    </AsyncData>
  )
}

function FavoriteCard({ item }: { item: FavoriteSummary }) {
  const href =
    item.kind === 'cocktail'
      ? `/cocktails/${segment(item.slug)}`
      : item.catalogSlug
        ? `/cocktails/${segment(item.catalogSlug)}?source=community`
        : `/community/posts/${segment(item.postId)}`
  return (
    <li>
      <Link to={href}>
        <Photo alt="" src={item.imageUrl} />
        <strong>{item.name}</strong>
        <small>{item.kind === 'cocktail' ? '공식 도감' : '유저 레시피'}</small>
      </Link>
    </li>
  )
}
