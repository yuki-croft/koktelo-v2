# 1-Pager 033: 마케팅 수신 철회 · 탈퇴 안내 · 상담 AI 고지

- 작성일: 2026-12-07
- 상태: 완료
- 근거: 재점검 23, 결정 8. [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/033-privacy-settings` · 마이그레이션 없음 · 선행 031(`/support/tickets/new` 화면)

## 1. 문제

가입 약관은 "언제든 그만 받을 수 있어요"(마케팅 수신), "보관 기간: 회원 탈퇴 시까지"라고 약속하지만, 설정에서 바꿀 수 있는 값은 닉네임뿐이다. 상담 질문과 대화 이력이 외부 AI에 전달된다는 사실도 입력하는 곳에서 알리지 않는다.

## 2. 결정

- 마케팅 수신 철회·재동의는 **설정 화면의 토글**로 만든다.
- 탈퇴는 기능으로 만들지 않고 **고객 지원 문의로 요청**한다고 안내한다. 실제 삭제·익명화 절차는 이번 범위 밖이다(별도 결정 필요, 인계서 §6).
- 상담 입력창 가까이에 외부 AI 전달 사실을 적는다.

## 3. 설계 — 백엔드

### 3-1. `User`

```java
/** 마케팅 수신 동의를 바꾼다. 이미 같은 상태면 동의 시각을 유지한다. */
public void changeMarketing(boolean agreed, Instant now) {
    if (agreed && marketingAgreedAt == null) {
        marketingAgreedAt = now;
    } else if (!agreed) {
        marketingAgreedAt = null;
    }
    updatedAt = now;   // 기존 changeNickname과 같은 방식으로
}
```

### 3-2. API

- `PATCH /api/v1/me/marketing`, 본문 `{ "agreed": true | false }`(`@NotNull Boolean agreed`), 응답 `MeResponse`.
- `AuthRequests`(또는 `ProfileUpdate`가 있는 DTO 파일)에 `record MarketingUpdate(@NotNull(message = "수신 동의 여부를 보내 주세요.") Boolean agreed)`.
- `ProfileService.changeMarketing(Long userId, boolean agreed)` → `MeResponse.from(user)`. `changeNickname`과 같은 트랜잭션·조회 방식을 따른다.
- `MeController`에 `@PatchMapping("/marketing")`.
- `MeResponse`에 `boolean marketingAgreed`(= `user.getMarketingAgreedAt() != null`)를 **마지막 필드로** 추가한다. 로그인·`/auth/me`·프로필 응답 모두 이 레코드를 쓰므로 함께 바뀐다.

## 4. 설계 — 프런트엔드

### 4-1. 타입

`shared/api/types.ts`의 `Me`에 `marketingAgreed: boolean`.

### 4-2. 설정 화면 (`features/account/Settings.tsx`)

`ProfileSettings` 아래에 섹션 두 개를 더한다(로그인했을 때만).

```tsx
function MarketingSettings({ user }: { user: Me }) {
  const saved = useMutation({
    mutationFn: (agreed: boolean) => api.patch<Me>('/me/marketing', { agreed }),
    onSuccess: updateSessionUser,
  })
  return (
    <section className="paper-form">
      <h2>소식 받기</h2>
      <label className="check-field">
        <input type="checkbox" checked={user.marketingAgreed} disabled={saved.isPending}
               onChange={(event) => saved.mutate(event.target.checked)} />{' '}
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
      <p>탈퇴는 고객 지원 문의로 요청해 주세요. 운영팀이 확인한 뒤 계정과 개인정보를 지우고 결과를 문의에 답해 드려요.
         법령에 따라 보관해야 하는 정보는 그 기간 동안만 보관해요.</p>
      <Link className="button button-glass"
            to="/support/tickets/new"
            state={{ title: '회원 탈퇴 요청', body: '회원 탈퇴를 요청해요.' }}>
        탈퇴 요청하기
      </Link>
    </section>
  )
}
```

`TicketNew`(031)가 `location.state.title`·`body`를 받아 미리 채운다.

### 4-3. 가입 약관 문구 (`features/account/TermsAgreement.tsx`)

- `MARKETING_TERMS` 두 번째 줄: "동의하지 않아도 모든 기능을 쓸 수 있고, **설정에서** 언제든 그만 받을 수 있어요."
- `REQUIRED_TERMS` 보관 기간 줄: "보관 기간: 회원 탈퇴 시까지(탈퇴는 고객 지원 문의로 요청). 법령에 따라 보관해야 하는 정보는 그 기간 동안만 보관해요."

### 4-4. 상담 AI 고지 (`features/support/Chat.tsx`)

입력창(전송 버튼이 있는 폼) 바로 위나 아래에 작은 안내:

```tsx
<small className="muted">
  답변을 만들기 위해 질문과 이 상담의 대화 기록이 외부 AI(EXAONE)에 전달돼요. 개인정보는 적지 말아 주세요.
</small>
```

## 5. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `user/domain/User.java` | `changeMarketing` |
| `user/service/ProfileService.java`, `user/web/MeController.java`, `user/dto/MeResponse.java`, 요청 DTO | 3-2 |
| `frontend/src/shared/api/types.ts` | `marketingAgreed` |
| `frontend/src/features/account/Settings.tsx`, `TermsAgreement.tsx` | 4-2, 4-3 |
| `frontend/src/features/support/Chat.tsx` | 4-4 |
| `frontend/API-CONTRACT.md` | `PATCH /me/marketing`, `MeResponse.marketingAgreed`, 탈퇴 요청 경로, 상담 외부 AI 전달 |

## 6. 하지 말 것

- 탈퇴(계정 삭제) API를 만들지 않는다.
- 동의 이력 테이블을 새로 만들지 않는다(현재 `marketing_agreed_at` 하나로 충분).

## 7. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 철회하면 `marketingAgreed=false`, 다시 동의하면 `true`, 같은 값으로 다시 동의하면 시각 유지 | 단위 · 웹 | `UserTest.changeMarketing`, `MeControllerTest`(PATCH 200 + 응답 필드, 로그인 없으면 401, `agreed` 누락 400) |
| 로그인·`/auth/me` 응답에 `marketingAgreed` | 웹 | 기존 `AuthController` 응답 테스트에 필드 확인 추가 |
| 설정 토글·탈퇴 안내·상담 고지가 보임 | 수동 | 화면 확인 후 결과 기록 |

## 8. 검증 결과

- 2026-12-08 · [구현 커밋 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/48022974703)에서 `backend`·`frontend` 통과. [DB 통합 테스트 게이트](https://github.com/yuki-croft/koktelo-v2/actions/runs/48022974703/job/147328444703#step:7:1) 통과, 10개 클래스에서 테스트 39개 실행, 건너뜀 0.
- 단위·웹 테스트에서 수신 철회, 재동의, 같은 값으로 재요청할 때 동의 시각 유지, 로그인·가입·내 정보의 `marketingAgreed` 응답을 확인했다.
- 2026-12-08 · ChatGPT 내장 브라우저에서 로컬 테스트 계정 응답으로 화면을 확인했다. 수신 철회·재동의 후 체크 상태가 바뀌었고, 탈퇴 문의 제목·본문이 자동 입력됐고, 상담 입력창 위에 외부 AI 전달 고지가 표시됐다.
- 사용자 확인에 따라 약관 시행일 `2026-12-04`를 유지했다.
- [PR 최신 검사](https://github.com/yuki-croft/koktelo-v2/pull/10/checks)
