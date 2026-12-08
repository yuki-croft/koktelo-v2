import { Fragment, useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useQuality } from '../../design/quality/QualityContext'
import { WaterlineNav } from '../../design/waterline/WaterlineNav'
import { api } from '../../shared/api/client'
import { updateSessionUser, useSession } from '../../shared/api/queries'
import type { Me, Theme } from '../../shared/api/types'
import { Bolt, Laptop, Moon, Sparkles, Sun } from '../../shared/icons'
import { FormError, PageHeading } from '../../shared/ui'
import { INVALID_NICKNAME, NICKNAME_PATTERN, NicknameField, normalizeNickname } from './AccountFields'

/** 설정: 화면 테마 · 화면 효과 · 계정 정보 */

const themeOptions = [
  { value: 'system' as const, label: '시스템', icon: Laptop },
  { value: 'light' as const, label: '라이트', icon: Sun },
  { value: 'dark' as const, label: '다크', icon: Moon },
]

const qualityOptions = [
  { value: 'liquid' as const, label: '글래스', icon: Sparkles },
  { value: 'lite' as const, label: '라이트', icon: Bolt },
]

type ThemeProps = { theme: Theme; effective: 'light' | 'dark'; changeTheme: (value: Theme) => void }

export function SettingsPage({ theme, effective, changeTheme }: ThemeProps) {
  const user = useSession().data
  return (
    <div className="narrow-page">
      <PageHeading title="설정" />
      <section className="paper-form">
        <ThemeSettings theme={theme} effective={effective} changeTheme={changeTheme} />
        <QualitySettings />
      </section>
      {user && (
        <Fragment key={user.id}>
          <ProfileSettings user={user} />
          <MarketingSettings user={user} />
          <AccountClosing />
        </Fragment>
      )}
    </div>
  )
}

function ThemeSettings({ theme, effective, changeTheme }: ThemeProps) {
  return (
    <>
      <div>
        <h2>화면 테마</h2>
        <p className="muted">
          현재 {effective === 'dark' ? '다크' : '라이트'} 모드
          {theme === 'system' ? ' · 기기 설정과 연동 중' : ''}
        </p>
      </div>
      <WaterlineNav activeKey={theme} appearance="dock" className="wl-choice wl-setting-choice" aria-label="테마 선택">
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
    </>
  )
}

function QualitySettings() {
  const { pref, quality, setPref } = useQuality()
  return (
    <>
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
      <WaterlineNav activeKey={quality} appearance="dock" className="wl-choice wl-setting-choice" aria-label="화면 효과">
        {qualityOptions.map(({ value, label, icon: Icon }) => (
          <button
            type="button"
            key={value}
            aria-current={quality === value || undefined}
            aria-pressed={quality === value}
            onClick={() => setPref(value)}
          >
            <Icon size={17} aria-hidden />
            <span className="wl-nav-label">{label}</span>
          </button>
        ))}
      </WaterlineNav>
    </>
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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!NICKNAME_PATTERN.test(normalizedNickname)) {
      saved.reset()
      setNicknameError(INVALID_NICKNAME)
      event.currentTarget.querySelector<HTMLInputElement>('[name="nickname"]')?.focus()
      return
    }
    if (normalizedNickname !== user.nickname) saved.mutate(normalizedNickname)
  }

  return (
    <form className="paper-form" onSubmit={submit}>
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
        <button className="button button-solid" type="submit" disabled={saved.isPending || normalizedNickname === user.nickname}>
          닉네임 저장
        </button>
        <Link className="button button-glass" to="/password/forgot">
          비밀번호 재설정
        </Link>
      </div>
    </form>
  )
}

function MarketingSettings({ user }: { user: Me }) {
  const saved = useMutation({
    mutationFn: (agreed: boolean) => api.patch<Me>('/me/marketing', { agreed }),
    onSuccess: updateSessionUser,
  })

  return (
    <section className="paper-form">
      <h2>소식 받기</h2>
      <label className="check-field">
        <input
          type="checkbox"
          checked={user.marketingAgreed}
          disabled={saved.isPending}
          onChange={(event) => saved.mutate(event.target.checked)}
        />{' '}
        새 기능 · 이벤트 · 추천 레시피 소식을 이메일로 받기
      </label>
      <FormError error={saved.error} />
    </section>
  )
}

function AccountClosing() {
  return (
    <section className="paper-form">
      <h2>회원 탈퇴</h2>
      <p>
        탈퇴는 고객 지원 문의로 요청해 주세요. 운영팀이 확인한 뒤 계정과 개인정보를 지우고 결과를 문의에 답해 드려요.
        법령에 따라 보관해야 하는 정보는 그 기간 동안만 보관해요.
      </p>
      <Link className="button button-glass" to="/support/tickets/new"
        state={{ title: '회원 탈퇴 요청', body: '회원 탈퇴를 요청해요.' }}>
        탈퇴 요청하기
      </Link>
    </section>
  )
}
