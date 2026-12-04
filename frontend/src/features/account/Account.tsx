import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { BookOpen, Heart, Laptop, Moon, Settings, Shield, Sun } from '../../shared/icons'
import { Link, useNavigate } from 'react-router'
import { useQuality } from '../../design/quality/QualityContext'
import { WaterlineNav } from '../../design/waterline/WaterlineNav'
import { api, authApi, segment, withParams } from '../../shared/api/client'
import { invalidate, replaceSession, updateSessionUser, useResource, useSession } from '../../shared/api/queries'
import type {
  FavoriteSummary,
  Me,
  Notification,
  Page,
  PostSummary,
  Theme,
} from '../../shared/api/types'
import { internalPath, useListLocation } from '../../shared/location'
import { dateText } from '../../shared/text'
import { AsyncData, FormError, PageHeading, Paging, Photo, State } from '../../shared/ui'
import { INVALID_NICKNAME, NICKNAME_PATTERN, NicknameField, normalizeNickname } from './AccountFields'

export function MyPage() {
  const user = useSession().data
  const { params, page, update, setPage } = useListLocation()
  const view = params.get('view') === 'posts' ? 'posts' : 'favorites'
  const navigate = useNavigate()
  const favorites = useResource<Page<FavoriteSummary>>(
    withParams('/me/favorites', { page, size: 12 }),
    view === 'favorites',
  )
  const posts = useResource<Page<PostSummary>>(
    withParams('/me/posts', { page, size: 12 }),
    view === 'posts',
  )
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
      <header className="wl-profile">
        <small>내 바</small>
        <div>
          <h1>{user.nickname}</h1>
          <p>{user.email}</p>
        </div>
        <WaterlineNav
          activeKey={view}
          appearance="dock"
          className="wl-choice"
          aria-label="마이 보기"
        >
          <button
            type="button"
            aria-current={view === 'favorites' || undefined}
            aria-pressed={view === 'favorites'}
            onClick={() => update('view', '')}
          >
            <Heart size={16} aria-hidden /> <span className="wl-nav-label">즐겨찾기</span>
          </button>
          <button
            type="button"
            aria-current={view === 'posts' || undefined}
            aria-pressed={view === 'posts'}
            onClick={() => update('view', 'posts')}
          >
            <BookOpen size={16} aria-hidden /> <span className="wl-nav-label">내 게시글</span>
          </button>
        </WaterlineNav>
      </header>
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
        {view === 'favorites' ? (
          <AsyncData result={favorites} label="즐겨찾기를">
            {(data) => (
              <>
                {data.items.length ? (
                  <ul className="favorite-list">
                    {data.items.map((item) => (
                      <FavoriteCard
                        key={
                          item.kind === 'cocktail'
                            ? `cocktail:${item.slug}`
                            : `recipe:${item.postId}`
                        }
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
        ) : (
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
        )}
      </section>
      <button
        type="button"
        className="button button-plain"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        로그아웃
      </button>
      <FormError error={logout.error} />
    </div>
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

export function Notifications() {
  const { page, setPage } = useListLocation()
  const result = useResource<Page<Notification>>(
    withParams('/me/notifications', { page, size: 16 }),
  )
  const navigate = useNavigate()
  const read = useMutation({
    mutationFn: (id: string) => api.put(`/me/notifications/${segment(id)}/read`),
    onSuccess: () => invalidate('/me/notifications'),
  })

  return (
    <div className="narrow-page">
      <PageHeading title="알림" />
      <AsyncData result={result} label="알림을">
        {(data) => (
          <>
            {data.items.length ? (
              <ul className="record-list notification-list">
                {data.items.map((note) => (
                  <li key={note.id}>
                    <button
                      type="button"
                      className="record-button"
                      data-unread={!note.read || undefined}
                      disabled={read.isPending}
                      onClick={() => {
                        const go = () => {
                          if (note.targetPath) void navigate(internalPath(note.targetPath))
                        }
                        if (!note.read) read.mutate(note.id, { onSuccess: go })
                        else go()
                      }}
                    >
                      <strong>{note.title}</strong>
                      <small>{note.description}</small>
                      <time dateTime={note.createdAt}>{dateText(note.createdAt)}</time>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <State title="아직 받은 알림이 없어요" />
            )}
            <Paging page={data} onPage={setPage} />
          </>
        )}
      </AsyncData>
      <FormError error={read.error} />
    </div>
  )
}

const themeOptions = [
  { value: 'system' as const, label: '시스템', icon: Laptop },
  { value: 'light' as const, label: '라이트', icon: Sun },
  { value: 'dark' as const, label: '다크', icon: Moon },
]

export function SettingsPage({
  theme,
  effective,
  changeTheme,
}: {
  theme: Theme
  effective: 'light' | 'dark'
  changeTheme: (value: Theme) => void
}) {
  const user = useSession().data
  const { pref, quality, setPref } = useQuality()
  const qualityOptions = [
    ['liquid', '글래스'],
    ['lite', '라이트'],
  ] as const
  return (
    <div className="narrow-page">
      <PageHeading title="설정" />
      <section className="paper-form">
        <div>
          <h2>화면 테마</h2>
          <p className="muted">
            현재 {effective === 'dark' ? '다크' : '라이트'} 모드
            {theme === 'system' ? ' · 기기 설정과 연동 중' : ''}
          </p>
        </div>
        <WaterlineNav
          activeKey={theme}
          appearance="dock"
          className="wl-choice"
          aria-label="테마 선택"
        >
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <button
              type="button"
              key={value}
              aria-current={theme === value || undefined}
              aria-pressed={theme === value}
              onClick={() => changeTheme(value)}
            >
              <Icon size={17} aria-hidden />
              <span className="wl-nav-label">{label}</span>
            </button>
          ))}
        </WaterlineNav>
        <div>
          <h2>화면 효과</h2>
          <p className="muted">
            {pref === 'auto'
              ? `기기 성능과 투명도 설정에 맞춰 ${quality === 'lite' ? '라이트' : '글래스'}로 골랐어요. 직접 고르면 그 설정을 계속 써요.`
              : '직접 고른 설정을 쓰고 있어요.'}
            {pref !== 'auto' && (
              <>
                {' '}
                <button type="button" className="text-button" onClick={() => setPref('auto')}>
                  자동으로 되돌리기
                </button>
              </>
            )}
          </p>
        </div>
        <WaterlineNav
          activeKey={quality}
          appearance="dock"
          className="wl-choice"
          aria-label="화면 효과"
        >
          {qualityOptions.map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={quality === value}
              aria-current={quality === value || undefined}
              onClick={() => setPref(value)}
            >
              <span className="wl-nav-label">{label}</span>
            </button>
          ))}
        </WaterlineNav>
      </section>
      {user && <ProfileSettings key={user.id} user={user} />}
    </div>
  )
}

function ProfileSettings({ user }: { user: Me }) {
  const [nickname, setNickname] = useState(user.nickname)
  const [nicknameError, setNicknameError] = useState('')
  const normalizedNickname = normalizeNickname(nickname)
  const saved = useMutation({
    mutationFn: (nickname: string) => api.patch<Me>('/me/profile', { nickname }),
    onSuccess: updateSessionUser,
  })
  return (
    <form
      className="paper-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (!NICKNAME_PATTERN.test(normalizedNickname)) {
          saved.reset()
          setNicknameError(INVALID_NICKNAME)
          event.currentTarget.querySelector<HTMLInputElement>('[name="nickname"]')?.focus()
          return
        }
        if (normalizedNickname !== user.nickname) saved.mutate(normalizedNickname)
      }}
    >
      <h2>계정 정보</h2>
      <label className="field">
        이메일
        <input value={user.email} readOnly />
      </label>
      <NicknameField
        value={nickname}
        error={nicknameError}
        onChange={(value) => {
          setNickname(value)
          setNicknameError('')
        }}
      />
      <FormError error={saved.error} />
      {saved.isSuccess && (
        <p className="form-success" role="status">
          계정 정보를 저장했어요.
        </p>
      )}
      <div className="actions">
        <button
          className="button button-solid"
          type="submit"
          disabled={saved.isPending || normalizedNickname === user.nickname}
        >
          닉네임 저장
        </button>
        <Link className="button button-glass" to="/password/forgot">
          비밀번호 재설정
        </Link>
      </div>
    </form>
  )
}
