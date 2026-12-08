import { useId } from 'react'

/** 백엔드 AuthService.TERMS_VERSION과 같다. 약관 문구를 바꾸면 둘 다 올린다 */
export const TERMS_VERSION = '2026-12-04'

export type TermsChoice = { required: boolean; marketing: boolean }

const REQUIRED_TERMS = [
  'Koktelo Community는 칵테일 도감과 레시피 · 질문 게시판을 제공하는 커뮤니티예요.',
  '수집하는 정보: 이메일(로그인 · 안내 메일), 닉네임(게시글 · 댓글 표시), 비밀번호(암호화해 저장).',
  '이용 목적: 회원 식별과 로그인, 게시글 · 댓글 · 즐겨찾기 · 고객 지원 제공, 운영 정책 위반 대응.',
  '보관 기간: 회원 탈퇴 시까지(탈퇴는 고객 지원 문의로 요청). 법령에 따라 보관해야 하는 정보는 그 기간 동안만 보관해요.',
  '운영 정책을 어긴 게시물은 숨겨질 수 있고, 계정은 임시 정지 또는 영구 정지될 수 있어요.',
  '필수 항목에 동의하지 않으면 가입할 수 없어요.',
]

const MARKETING_TERMS = [
  '새 기능 · 이벤트 · 추천 레시피 소식을 이메일로 받아요.',
  '동의하지 않아도 모든 기능을 쓸 수 있고, 설정에서 언제든 그만 받을 수 있어요.',
]

/** 회원가입 약관: 전체 동의 + 필수 1개(이용약관 · 개인정보 수집 및 이용) + 선택 1개(마케팅 수신) */
export function TermsAgreement({
  value,
  error,
  onChange,
}: {
  value: TermsChoice
  error: string
  onChange: (next: TermsChoice) => void
}) {
  const errorId = useId()
  const all = value.required && value.marketing
  return (
    <fieldset className="terms" aria-describedby={error ? errorId : undefined}>
      <legend>약관 동의</legend>
      <label className="check-field terms-all">
        <input
          type="checkbox"
          checked={all}
          onChange={(event) => onChange({ required: event.target.checked, marketing: event.target.checked })}
        />
        모두 동의해요
      </label>
      <TermsItem
        name="terms"
        tag="필수"
        title="서비스 이용약관 · 개인정보 수집 및 이용"
        lines={REQUIRED_TERMS}
        checked={value.required}
        invalid={Boolean(error)}
        onChange={(checked) => onChange({ ...value, required: checked })}
      />
      <TermsItem
        name="marketing"
        tag="선택"
        title="마케팅 정보 수신"
        lines={MARKETING_TERMS}
        checked={value.marketing}
        invalid={false}
        onChange={(checked) => onChange({ ...value, marketing: checked })}
      />
      {error && (
        <small id={errorId} className="field-error" role="alert">
          {error}
        </small>
      )}
      <small className="terms-version">약관 시행일 {TERMS_VERSION}</small>
    </fieldset>
  )
}

function TermsItem({
  name,
  tag,
  title,
  lines,
  checked,
  invalid,
  onChange,
}: {
  name: string
  tag: '필수' | '선택'
  title: string
  lines: string[]
  checked: boolean
  invalid: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="terms-item">
      <label className="check-field">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className={`terms-tag terms-tag--${tag === '필수' ? 'required' : 'optional'}`}>{tag}</span>
        {title}
      </label>
      <details>
        <summary>내용 보기</summary>
        <ul>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>
    </div>
  )
}
