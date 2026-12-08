import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import cover from '../../assets/reference-dry-martini.jpg'
import { Glass } from '../../design/glass/Glass'
import { authApi, withParams } from '../../shared/api/client'
import { replaceSession } from '../../shared/api/queries'
import { Turnstile } from '../../shared/captcha/Turnstile'
import { useAuthCaptcha } from './useAuthCaptcha'
import { internalPath } from '../../shared/location'
import { FormError, State } from '../../shared/ui'
import {
  INVALID_NICKNAME,
  NICKNAME_PATTERN,
  NicknameField,
  newPasswordError,
  normalizeNickname,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULE,
} from './AccountFields'
import { BlockedNotice, isBlocked } from './BlockedNotice'
import { TermsAgreement, type TermsChoice } from './TermsAgreement'

const titles = {
  login: '로그인',
  signup: '회원가입',
  forgot: '비밀번호 찾기',
  reset: '새 비밀번호 설정',
}
type AuthMode = keyof typeof titles
type AuthInput = { email: string; nickname: string; password: string; terms: TermsChoice; captchaToken: string }

const submitLabel: Record<AuthMode, string> = {
  login: '로그인',
  signup: '계정 만들기',
  forgot: '재설정 링크 받기',
  reset: '비밀번호 바꾸기',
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

/** 로그인 · 가입 · 비밀번호 찾기 · 재설정 요청. 성공하면 세션을 바꾸고 돌아갈 화면으로 간다 */
function useAuthMutation(mode: AuthMode, returnTo: string, token: string | null, onNotice: (text: string) => void) {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: async ({ email, nickname, password, terms, captchaToken }: AuthInput) => {
      const captcha = captchaToken || undefined
      if (mode === 'login') return authApi.login({ email, password, captchaToken: captcha })
      if (mode === 'signup')
        return authApi.signup({
          email,
          nickname,
          password,
          termsAgreed: terms.required,
          marketingAgreed: terms.marketing,
          captchaToken: captcha,
        })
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
      onNotice(
        mode === 'forgot'
          ? '이 이메일로 가입한 계정이 있다면 몇 분 안에 재설정 메일이 도착해요. 메일이 오지 않으면 스팸함을 확인하고 다시 요청해 주세요. 다시 요청하면 이전 링크는 쓸 수 없어요.'
          : '비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.',
      )
    },
  })
}

function AuthForm({ mode }: { mode: AuthMode }) {
  const [params] = useSearchParams()
  const [notice, setNotice] = useState('')
  const [nicknameError, setNicknameError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [terms, setTerms] = useState<TermsChoice>({ required: false, marketing: false })
  const [termsError, setTermsError] = useState('')
  const returnTo = internalPath(params.get('returnTo'))
  const token = params.get('token')
  const mutation = useAuthMutation(mode, returnTo, token, setNotice)
  const captcha = useAuthCaptcha(mode, mutation.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const nickname = normalizeNickname(String(data.get('nickname') ?? ''))
    const password = String(data.get('password') ?? '')
    setNotice('')
    const problem = validate(mode, nickname, password, terms)
    if (problem) {
      mutation.reset()
      if (problem.field === 'nickname') setNicknameError(problem.message)
      if (problem.field === 'password') setPasswordError(problem.message)
      if (problem.field === 'terms') setTermsError(problem.message)
      form.querySelector<HTMLElement>(`[name="${problem.field}"]`)?.focus()
      return
    }
    if (captcha.phase === 'loading' || captcha.phase === 'error' || (captcha.visible && !captcha.token)) {
      mutation.reset()
      setNotice('')
      captcha.setMissing(true)
      return
    }
    mutation.mutate(
      { email: String(data.get('email') ?? '').trim(), nickname, password, terms, captchaToken: captcha.token },
      { onError: () => captcha.reset() },
    )
  }

  if (mode === 'reset' && !token) return <ResetLinkMissing />
  return (
    <Glass variant="sheet" className="wl-sign">
      <h1>{titles[mode]}</h1>
      <form className="auth-form" onSubmit={submit}>
        <AuthFields
          mode={mode}
          nicknameError={nicknameError}
          passwordError={passwordError}
          onNicknameChange={() => setNicknameError('')}
          onPasswordChange={(error) => setPasswordError(error)}
        />
        {mode === 'signup' && (
          <TermsAgreement
            value={terms}
            error={termsError}
            onChange={(next) => {
              setTerms(next)
              setTermsError('')
            }}
          />
        )}
        {captcha.phase === 'loading' && <p className="muted">보안 확인을 준비하는 중이에요…</p>}
        {captcha.phase === 'error' && (
          <div className="form-error" role="alert">
            <p>보안 확인 설정을 불러오지 못했어요.</p>
            <button type="button" className="button button-glass button-small" onClick={captcha.reloadConfig}>
              다시 불러오기
            </button>
          </div>
        )}
        {(captcha.phase === 'ready' || (captcha.phase !== 'hidden' && captcha.missing)) && (
          <div className="field">
            {captcha.phase === 'ready' && (
              <Turnstile siteKey={captcha.siteKey} resetKey={captcha.resetKey} onToken={captcha.setToken} />
            )}
            {captcha.missing && (
              <p className="form-error" role="alert">
                보안 확인을 완료해 주세요.
              </p>
            )}
          </div>
        )}
        {isBlocked(mutation.error) ? <BlockedNotice error={mutation.error} /> : <FormError error={mutation.error} />}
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
          {mutation.isPending ? '잠시만 기다려 주세요' : submitLabel[mode]}
        </Glass>
      </form>
      <AuthLinks mode={mode} returnTo={returnTo} />
    </Glass>
  )
}

type Problem = { field: 'nickname' | 'password' | 'terms'; message: string }

function validate(mode: AuthMode, nickname: string, password: string, terms: TermsChoice): Problem | null {
  if (mode === 'signup' && !NICKNAME_PATTERN.test(nickname)) return { field: 'nickname', message: INVALID_NICKNAME }
  if (mode === 'signup' || mode === 'reset') {
    const message = newPasswordError(password)
    if (message) return { field: 'password', message }
  }
  if (mode === 'signup' && !terms.required)
    return { field: 'terms', message: '필수 약관에 동의해야 가입할 수 있어요.' }
  return null
}

function AuthFields({
  mode,
  nicknameError,
  passwordError,
  onNicknameChange,
  onPasswordChange,
}: {
  mode: AuthMode
  nicknameError: string
  passwordError: string
  onNicknameChange: () => void
  onPasswordChange: (error: string) => void
}) {
  return (
    <>
      {mode !== 'reset' && (
        <label className="field">
          이메일
          <input name="email" type="email" autoComplete="email" required maxLength={254} />
        </label>
      )}
      {mode === 'signup' && <NicknameField error={nicknameError} onChange={onNicknameChange} />}
      {mode !== 'forgot' && <PasswordField mode={mode} error={passwordError} onChange={onPasswordChange} />}
    </>
  )
}

function PasswordField({
  mode,
  error,
  onChange,
}: {
  mode: AuthMode
  error: string
  onChange: (error: string) => void
}) {
  const id = useId()
  const setsPassword = mode === 'signup' || mode === 'reset'
  return (
    <div className="field">
      <label htmlFor={id}>{mode === 'reset' ? '새 비밀번호' : '비밀번호'}</label>
      <input
        id={id}
        name="password"
        type="password"
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        minLength={setsPassword ? PASSWORD_MIN_LENGTH : undefined}
        maxLength={setsPassword ? PASSWORD_MAX_BYTES : 128}
        required
        onChange={() => onChange('')}
        onInvalid={setsPassword ? (event) => onChange(newPasswordError(event.currentTarget.value)) : undefined}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={setsPassword ? `${id}-hint${error ? ` ${id}-error` : ''}` : undefined}
      />
      {setsPassword && <small id={`${id}-hint`}>{PASSWORD_RULE}</small>}
      {error && (
        <small id={`${id}-error`} className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  )
}

function AuthLinks({ mode, returnTo }: { mode: AuthMode; returnTo: string }) {
  return (
    <div className="auth-links">
      {mode === 'login' ? (
        <>
          <Link to={withParams('/signup', { returnTo })}>회원가입</Link>
          <Link to="/password/forgot">비밀번호 찾기</Link>
        </>
      ) : (
        <Link to={withParams('/login', { returnTo })}>로그인 화면으로</Link>
      )}
    </div>
  )
}

function ResetLinkMissing() {
  return (
    <Glass variant="sheet" className="wl-sign">
      <h1>{titles.reset}</h1>
      <State
        kind="error"
        title="재설정 링크가 올바르지 않아요"
        description="메일에 있는 링크를 다시 눌러 주세요. 링크가 만료됐다면 재설정 메일을 새로 받아 주세요."
        action={
          <Link className="button button-glass" to="/password/forgot">
            재설정 메일 다시 받기
          </Link>
        }
      />
    </Glass>
  )
}
