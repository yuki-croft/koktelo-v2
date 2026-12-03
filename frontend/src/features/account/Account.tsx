import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Bell, BookOpen, Heart, Laptop, LifeBuoy, Moon, Settings, Shield, Sun } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import cover from '../../assets/reference-dry-martini.jpg'
import { Glass } from '../../design/glass/Glass'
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

const titles = {
  login: '로그인',
  signup: '회원가입',
  forgot: '비밀번호 찾기',
  reset: '새 비밀번호 설정',
}
type AuthMode = keyof typeof titles

const NICKNAME_RULE = '한글 · 영문 · 숫자 · 밑줄 2~20자'
const NICKNAME_PATTERN = /^[가-힣A-Za-z0-9_]{2,20}$/u
const INVALID_NICKNAME = '닉네임의 글자 수와 사용할 수 있는 문자를 확인해 주세요.'
const PASSWORD_MIN_LENGTH = 8
const PASSWORD_MAX_BYTES = 72
const PASSWORD_RULE = '8자 이상, UTF-8 기준 72바이트 이하'
const SHORT_PASSWORD = '비밀번호를 8자 이상 입력해 주세요.'

function normalizeNickname(value: string) {
  return value.trim().normalize('NFC')
}

function newPasswordError(value: string) {
  if (value.length < PASSWORD_MIN_LENGTH) return SHORT_PASSWORD
  if (new TextEncoder().encode(value).byteLength > PASSWORD_MAX_BYTES) {
    return '비밀번호가 UTF-8 기준 72바이트를 넘었어요.'
  }
  return ''
}

function NicknameField({
  value,
  error,
  onChange,
}: {
  value?: string
  error: string
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>닉네임</label>
      <input
        id={id}
        name="nickname"
        autoComplete="nickname"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-required="true"
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
      />
      <small id={`${id}-hint`}>{NICKNAME_RULE}</small>
      {error && (
        <small id={`${id}-error`} className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  )
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  return (
    <div className="k-screen k-screen--login">
      <div className="wl-login">
        <div className="wl-picture" aria-hidden>
          <img src={cover} alt="" />
        </div>
        <AuthForm key={mode} mode={mode} />
      </div>
    </div>
  )
}

function AuthForm({ mode }: { mode: AuthMode }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [notice, setNotice] = useState('')
  const [nicknameError, setNicknameError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const passwordId = useId()
  const setsPassword = mode === 'signup' || mode === 'reset'
  const returnTo = internalPath(params.get('returnTo'))
  const token = params.get('token')
  const mutation = useMutation({
    mutationFn: async ({
      email,
      nickname,
      password,
    }: {
      email: string
      nickname: string
      password: string
    }) => {
      if (mode === 'login') return authApi.login({ email, password })
      if (mode === 'signup') return authApi.signup({ email, nickname, password })
      if (mode === 'forgot') {
        await authApi.requestPasswordReset(email)
        return null
      }
      await authApi.resetPassword(token, password)
      return null
    },
    onSuccess: async (user) => {
      if (user) {
        await replaceSession(user)
        void navigate(returnTo, { replace: true })
        return
      }
      setNotice(
        mode === 'forgot'
          ? '해당 주소로 가입했다면 재설정 안내가 도착해요.'
          : '비밀번호를 변경했어요. 새 비밀번호로 로그인해 주세요.',
      )
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const nickname = normalizeNickname(String(form.get('nickname') ?? ''))
    const password = String(form.get('password') ?? '')
    setNotice('')

    if (mode === 'signup' && !NICKNAME_PATTERN.test(nickname)) {
      mutation.reset()
      setNicknameError(INVALID_NICKNAME)
      formElement.querySelector<HTMLInputElement>('[name="nickname"]')?.focus()
      return
    }

    if (setsPassword) {
      const error = newPasswordError(password)
      if (error) {
        mutation.reset()
        setPasswordError(error)
        formElement.querySelector<HTMLInputElement>('[name="password"]')?.focus()
        return
      }
    }

    mutation.mutate({
      email: String(form.get('email') ?? '').trim(),
      nickname,
      password,
    })
  }

  const login = withParams('/login', { returnTo })
  return (
    <Glass variant="sheet" className="wl-sign">
      <h1>{titles[mode]}</h1>
      {mode === 'reset' && !token ? (
        <State
          kind="error"
          title="재설정 링크를 확인해 주세요"
          action={
            <Link className="button button-glass" to="/password/forgot">
              다시 요청
            </Link>
          }
        />
      ) : (
        <form className="auth-form" onSubmit={submit}>
          {mode !== 'reset' && (
            <label className="field">
              이메일
              <input name="email" type="email" autoComplete="email" required maxLength={254} />
            </label>
          )}
          {mode === 'signup' && (
            <NicknameField error={nicknameError} onChange={() => setNicknameError('')} />
          )}
          {mode !== 'forgot' && (
            <div className="field">
              <label htmlFor={passwordId}>{mode === 'reset' ? '새 비밀번호' : '비밀번호'}</label>
              <input
                id={passwordId}
                name="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={setsPassword ? PASSWORD_MIN_LENGTH : undefined}
                maxLength={setsPassword ? PASSWORD_MAX_BYTES : 128}
                required
                onChange={() => setPasswordError('')}
                onInvalid={setsPassword ? (event) => setPasswordError(newPasswordError(event.currentTarget.value)) : undefined}
                aria-invalid={Boolean(passwordError) || undefined}
                aria-describedby={
                  setsPassword ? `${passwordId}-hint${passwordError ? ` ${passwordId}-error` : ''}` : undefined
                }
              />
              {setsPassword && <small id={`${passwordId}-hint`}>{PASSWORD_RULE}</small>}
              {passwordError && (
                <small id={`${passwordId}-error`} className="field-error" role="alert">
                  {passwordError}
                </small>
              )}
            </div>
          )}
          <FormError error={mutation.error} />
          {notice && (
            <p className="form-success" role="status">
              {notice}
            </p>
          )}
          <Glass
            as="button"
            variant="action"
            className="wl-action"
            type="submit"
            disabled={mutation.isPending || (mode === 'reset' && Boolean(notice))}
          >
            {mutation.isPending
              ? '처리 중'
              : {
                  login: '로그인',
                  signup: '계정 만들기',
                  forgot: '재설정 링크 받기',
                  reset: '비밀번호 변경',
                }[mode]}
          </Glass>
        </form>
      )}
      <div className="auth-links">
        {mode === 'login' ? (
          <>
            <Link to={withParams('/signup', { returnTo })}>회원가입</Link>
            <Link to="/password/forgot">비밀번호 찾기</Link>
          </>
        ) : (
          <Link to={login}>로그인 화면</Link>
        )}
      </div>
    </Glass>
  )
}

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
          appearance="library"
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
        <Link to="/notifications">
          <Bell size={18} aria-hidden />
          알림
        </Link>
        <Link to="/support">
          <LifeBuoy size={18} aria-hidden />내 문의
        </Link>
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
                    action={
                      <Link to="/cocktails" className="button button-glass">
                        도감 열기
                      </Link>
                    }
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
  const { pref, setPref } = useQuality()
  const qualityOptions = [
    ['auto', '자동'],
    ['liquid', '리퀴드'],
    ['standard', '틴트'],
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
          appearance="library"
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
        <h2>유리 모드</h2>
        <WaterlineNav
          activeKey={pref}
          appearance="library"
          className="wl-choice"
          aria-label="유리 모드"
        >
          {qualityOptions.map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={pref === value}
              aria-current={pref === value || undefined}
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
