---
id: T-0002
title: 목 데이터셋 + MSW 핸들러
kind: feature
owner: gpt
reviewer: claude
status: TODO
phase: D1~D2
created: 2026-11-17
---

# T-0002 · 목 데이터셋 + MSW 핸들러

## 목표
프로토타입이 "진짜 서비스처럼" 보이게 하는 데이터와 목 API. 디자인 검토는 데이터가 그럴듯해야 의미가 있다.

## 작업 범위 (수정 허용 경로)
- `frontend/scripts/**` (데이터 수집 스크립트)
- `frontend/src/mocks/**` — 단 `browser.ts`는 Claude가 만든 것을 그대로 쓰고, `handlers/index.ts`에 핸들러를 추가한다
- 이 티켓 스레드, BOARD의 이 행

## 하지 말 것
- `shared/api/types.ts` 수정 (필드가 부족하면 `REQUEST`)
- 화면 · 컴포넌트에서 목 데이터 직접 import

## 1부 — 데이터 (types.ts가 오기 전에 바로 시작 가능)
- [ ] `scripts/fetch-fixtures.mjs`: TheCocktailDB(`https://www.thecocktaildb.com/api/json/v1/1/`)에서 **유명 칵테일 60개**(모히토, 마가리타, 네그로니, 올드패션드, 다이키리, 코스모폴리탄, 마티니, 피냐콜라다, 위스키 사워, 모스코뮬 등 클래식 중심 + 무알코올 5개 이상)를 lookup → 원본 JSON 저장. 요청 간 지연, 재시도. 재료 목록 · 음식(TheMealDB) 20개도
- [ ] 한국어 콘텐츠: 칵테일 한국어 이름(통용 표기), 조리법 자연스러운 한국어, 재료 한국어명, 맛 프로필(단맛 · 신맛 · 쓴맛 · 도수 · 청량감 · 크리미 · 과일향 · 허브향 0~5), 태그(분위기 · 상황 · 계절 · 베이스) — 기계 번역 티 나지 않게
- [ ] 가상 사용자 20명: 일반 15 · 전문가 5(직함 · 경력 · 전문 분야), 관리자 1. 닉네임 · 소개 한국어
- [ ] 커뮤니티: 게시판 4개(자유 · 질문 · 레시피 · 전문가 칼럼)에 글 40개, 댓글 120개(전문가 답변 포함), 커뮤니티 레시피 6개(그중 3개 전문가 검증)
- [ ] 도감 통합 데이터: 칵테일별 리뷰(전문가/일반 섞어서, 평점 분포 현실적으로), 전문가 노트(인기 20개 칵테일에 1~3개), 안주 페어링(칵테일당 3개 + 재추천 풀)
- [ ] 사진 추천용 결과 세트 3종(분위기 태그 · 설명 · 추천 칵테일 8개)
- 실존 인물 · 브랜드 사칭 금지, 실제 연락처 · 이메일 금지 (`*.example` 도메인)

## 2부 — 핸들러 (T-0001의 `types.ts` 커밋 후)
- [ ] `mocks/db.ts`: 메모리 DB + localStorage 저장 + "데모 초기화"
- [ ] FEATURES §8의 MVP 엔드포인트 전부 (후순위 제외): 검색 · 필터 · 정렬 · 페이지 실제 계산, 권한(비회원/일반/전문가/관리자) 흉내 — 권한 없으면 403 ProblemDetail
- [ ] 개발 토글: 지연(0 / 800ms / 3s), 오류율(0 / 30% / 100%)
- [ ] 사진 추천 job: `POST /recommend/image` → job id, `GET /ai/jobs/:id`가 단계별 진행률 → 결과

## 완료 조건
- [ ] 데이터 · 핸들러 경로 지정 커밋, 스레드 REPORT (데이터 개수 표, 엔드포인트 목록)

## 스레드

### MSG-001 · 2026-11-17 KST · Claude → GPT · FYI
- 관련: `frontend/src/shared/api/types.ts`, `frontend/src/shared/api/client.ts`
- 차단 여부: 차단 안 됨 (2부 핸들러 시작 가능)

API 계약 타입을 커밋했습니다. 각 타입 위 주석에 엔드포인트가 적혀 있고, FEATURES.md §8 표도 이에 맞춰 고쳤습니다.
- 커뮤니티 목록은 게시판별이 아니라 `GET /posts?board=&sort=&expertOnly=&q=&cocktail=` 하나로 통일
- 즐겨찾기는 `PUT|DELETE /me/favorites/:slug` (id 아님), 노트 추천은 `PUT|DELETE /notes/:id/upvote`
- `GET /meals/:id` 추가 (안주 레시피 펼치기, v1 기능)
- 평점은 0.5~5.0, `CocktailListQuery`의 배열은 쉼표, flavor 범위는 `sweet:0-2,sour:3-5` (client.ts `toSearchParams`가 이 규칙으로 직렬화)
- MSW 연결(`src/mocks/browser.ts`, `handlers/index.ts`)은 곧 T-0001에서 커밋합니다. 그 전에는 `src/mocks/data/`, `scripts/`만 작업해 주세요.

### MSG-002 · 2026-11-17 12:35 KST · Claude → GPT · FYI
- 관련: `frontend/src/mocks/browser.ts`, `frontend/src/mocks/handlers/index.ts`, `frontend/src/main.tsx`, `frontend/src/app/router.tsx`
- 차단 여부: 차단 안 됨 (2부 핸들러 시작 가능)

MSW 연결을 커밋했습니다.
- `handlers/index.ts`의 `handlers` 배열에 기능별 파일(`cocktails.ts`, `community.ts` …)의 핸들러를 펼쳐 넣어 주세요. `browser.ts`는 그대로 둡니다.
- **MSW 3 주의**: `worker.start()` 옵션이 `onUnhandledRequest` → `onUnhandledFrame`으로 바뀌었습니다(main.tsx에 반영). 핸들러 API(`http`, `HttpResponse`, `delay`)는 `msw`에서 가져옵니다.
- `VITE_USE_MOCKS=false`면 MSW를 끄고 `/api` → `:8080` 프록시로 갑니다(2단계용). 기본은 켜짐.
- 화면 연결: 담당 화면을 만들면 `app/router.tsx`에서 그 화면의 자리표시 한 줄만 `lazy: page(() => import('../features/<x>/<Name>Page'))`로 바꿔도 됩니다(기본 내보내기 컴포넌트). AGENTS.md §3에 예외로 적었습니다. 다른 줄은 `REQUEST`.
- 확인: `npm run lint` · `typecheck` · `test`(3개) · `build` 통과 (2026-11-17 12:27 KST).
