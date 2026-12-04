# 1-Pager 017: 화면 품질 2단계, 게시판 나열 · 추가, 도수 자동 계산, 안내 문구 · 약관, UI 정리

- 작성일: 2026-12-04
- 상태: 진행. 사용자 선택(2026-12-04):
  - 도수: "비워 두면 자동"
  - 새 게시판: "관리자가 자유롭게 선택"(레시피 / 일반 글)
  - 품질: "자동이 기본, 직접 고르면 그것 유지"
- 근거: 사용자 요청 13개 항목, 계약 `frontend/API-CONTRACT.md`, 1-Pager 009 · 010 · 014 · 016

## 1. 범위와 결정

| 항목 | 결정 | 고른 이유 · 버린 선택지 |
|---|---|---|
| 화면 품질 | 글래스(liquid) · 라이트(lite) 두 가지만 둔다. 틴트(standard)와 `tint.css`는 지운다. auto는 CPU 등급으로 고른다: 코어 4개 이하, 메모리 4GB 이하, 짧은 연산 측정(한 번 데운 뒤 가운데 값)이 30ms를 넘으면 라이트, 그 밖은 글래스. 예전 저장값 `standard`는 auto로 돌린다. | 코어 · 메모리 신호만 쓰면 사파리 · 파이어폭스는 판정할 값이 없다. 연산 측정은 세션에 한 번만 한다(sessionStorage). 버린 선택지: GPU 측정. 첫 화면을 그리기 전에 끝나지 않는다. |
| 사이트 이름 | Koktelo Community. 문서 제목은 `페이지 · Koktelo Community`이다. 로고와 파비콘(`public/favicon.svg`)은 같은 획을 쓴다. AI 프롬프트의 서비스 이름도 바꾼다. | |
| 게시판 나열 | 메인(`/`)에 열린 게시판을 위에서 아래로 나열한다. 게시판마다 대표 글 1개와 목록 5개를 보여 주고, "○○ 글 더 보기"로 6개씩 늘린다. 글쓰기 · 정렬은 화면에 하나씩만 두고, 게시판은 글쓰기 화면에서 고른다. | 버린 선택지: 게시판마다 글쓰기 버튼. 같은 버튼이 화면에 여러 개 생긴다(요청 "중복 버튼 정리"). |
| 게시판 추가 | `POST /api/v1/admin/boards { key, kind, name, description }`, 응답 201 `BoardResponse`. key는 `[a-z][a-z0-9-]{1,19}`, kind는 `recipe`(재료 · 조주법 · 도감 등록) 또는 `general`(제목 · 본문 · 사진). 새 게시판은 맨 뒤에 공개 상태로 추가된다. key · kind는 만든 뒤 바꿀 수 없다. 중복 key는 409 `BOARD_KEY_TAKEN`, 잘못된 kind는 400 `BOARD_KIND_INVALID`. | DB V11: `ck_boards_key`를 형식 검사로 바꾸고 `kind` 열을 추가한다. `BoardKey` enum은 지우고 key는 문자열로 쓴다. 레시피 규칙은 `board.isRecipe()`로 판단한다. |
| 도수 자동 계산 | 작성자가 도수를 비워 두고 저장하면 커밋 뒤 EXAONE이 계산한다. 재료 이름 · 재료 도수 · 양 · 단위를 보내고 JSON `{"abv": n}`으로 받는다. 저장 위치는 `post_recipes.abv`(`abv_estimated=true`)이고, 도감에 등록된 레시피면 `cocktails.abv`에도 쓴다. 계산 기준은 공식 도감 추정값과 같다(얼음이 녹는 양 제외). | 처리 방식은 자동 답변 작업자(1-Pager 009)와 같다: DB 임대 선점 + 커밋 뒤 이벤트 + 주기 점검, 최대 3번. 상태 `none · pending · done · failed`(V12). 이미 도수 없이 올라온 레시피도 대상으로 둔다. 작성자가 도수를 적으면 그 값을 쓰고, 수정할 때 비우면 다시 계산한다. |
| 로그인 · 정지 안내 | 정지된 계정은 비밀번호가 맞을 때만 정지 안내(403)를 받는다. 응답에는 `suspendedUntil`(ISO) · `remainingDays`(올림, 1 이상)가 붙고, 안내 문구에는 한국 시간 해제 시각이 들어간다. 영구 정지는 `ACCOUNT_BANNED`이다. 비밀번호가 틀리면 일반 실패(401)와 똑같이 답한다. | 지금은 Spring이 비밀번호보다 먼저 잠금을 검사해, 비밀번호를 몰라도 정지 여부가 드러난다. 이 경우는 일반 실패로 바꾼다. 일반 오류 문구(401 · 403 · 404 · 500 · 네트워크)도 다음 행동을 알려 주는 문장으로 바꾼다. 프론트는 서버의 구체적인 안내를 우선 보여 준다. |
| 가입 약관 | 필수 1개(서비스 이용약관 · 개인정보 수집 및 이용)와 선택 1개(마케팅 정보 수신)를 두고, "모두 동의"와 "내용 보기"를 붙인다. 가입 요청에 `termsAgreed`(필수, `@AssertTrue`) · `marketingAgreed`를 받는다. DB V13: `users.terms_agreed_at`, `terms_version`, `marketing_agreed_at`. 약관 판은 `2026-12-04`. | 약관 문구는 초안이므로 실제 운영 전에 법률 검토가 필요하다. |
| UI 크기 | `area-sizing.css`에서 영역별로 크기를 맞춘다. 머리글 48, 도구 줄 48, 주 행동 44, 입력칸 50, 줄 안의 작은 버튼 36. 글 카드는 제목 17 · 요약 15 · 정보 13. | |
| 중복 버튼 | 같은 화면에서 같은 곳으로 가는 버튼을 하나로 줄인다. 머리글 로그인과 하단 "마이"는 로그인 전에 하단 칸을 "로그인"으로 바꾼다. 그 밖에 정리하는 곳: 마이의 알림 · 내 문의(머리글에 있음), 빈 화면의 "첫 글 쓰기" · "새 상담 시작" · "도감 열기", 글쓰기의 "커뮤니티 ↗"(취소와 같음), 문의 관리의 "민원 통계"(옆 메뉴와 같음). | |
| 독 빛 | 커서 위치 대신 고른 칸 가운데에 둔다(`--wl-glint-x`). 칸이 바뀌면 `@property` 전환으로 미끄러지고, 고른 칸이 없는 화면에서는 끈다. | |
| lockfile | `lucide-react`를 `package.json` · `package-lock.json`에서 지운다(다른 패키지가 쓰지 않음). | |

## 2. 계약 변경

- `Board` = 게시판 키(문자열). `BoardResponse`/`ManagedBoard`에 `kind` 추가. 새 경로 `POST /admin/boards`.
- `PostDetail.recipe`에 `abvEstimated` · `abvPending` 추가.
- `POST /auth/signup` 본문에 `termsAgreed`(필수 true) · `marketingAgreed` 추가.
- 403 `ACCOUNT_SUSPENDED`에 `suspendedUntil` · `remainingDays` 추가. 새 코드 `ACCOUNT_BANNED`.
- 새 오류 코드: `BOARD_KEY_TAKEN`(409), `BOARD_KIND_INVALID`(400).

## 3. 검증

- 백엔드 단위 · 웹:
  - `BoardAdminServiceTest`: 추가, 순서, 종류, 중복, 동시 중복
  - `AdminCommunityControllerTest`: 201 · 400 · 409
  - `PostInputResolverTest`: 종류별 레시피 규칙
  - `AbvPromptTest`: 표시, 해석, 범위
  - `AbvEstimatorTest`: 선점, 성공, 재시도, 즉시 실패, 재료 없음
  - `SuspensionNoticeTest`: 남은 날 올림, 한국 시간 문구, 영구 정지
  - `AuthFlowWebTest`: 정지 안내 필드, 비밀번호가 틀린 정지 계정, 영구 정지, 약관 필수 · 마케팅 저장
- 프론트 `npm test`:
  - `detect.test.ts`: CPU 등급, auto, 저장값
  - `recipeLines.test.ts`
- 브라우저: 메인에 게시판 2개 나열, 독 빛 위치, 설정의 화면 효과 2개, 가입 약관, 파비콘.
