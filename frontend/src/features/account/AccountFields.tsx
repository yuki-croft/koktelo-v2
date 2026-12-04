import { useId } from 'react'

/** 계정 입력 규칙과 닉네임 칸 — 가입 화면(AuthPage)과 설정(Account)이 함께 쓴다 */

export const NICKNAME_RULE = '한글 · 영문 · 숫자 · 밑줄 2~20자'
export const NICKNAME_PATTERN = /^[가-힣A-Za-z0-9_]{2,20}$/u
export const INVALID_NICKNAME = '닉네임의 글자 수와 사용할 수 있는 문자를 확인해 주세요.'
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_BYTES = 72
export const PASSWORD_RULE = '8자 이상, UTF-8 기준 72바이트 이하'
const SHORT_PASSWORD = '비밀번호를 8자 이상 입력해 주세요.'

export function normalizeNickname(value: string) {
  return value.trim().normalize('NFC')
}

export function newPasswordError(value: string) {
  if (value.length < PASSWORD_MIN_LENGTH) return SHORT_PASSWORD
  if (new TextEncoder().encode(value).byteLength > PASSWORD_MAX_BYTES) {
    return '비밀번호가 UTF-8 기준 72바이트를 넘었어요.'
  }
  return ''
}

export function NicknameField({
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
