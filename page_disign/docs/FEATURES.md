# 기능 명세

> 소유: Claude · 화면 세부(문구 · 배치)는 GPT가 구현하며 제안 가능

## 0. 범위

### 0.1 프로토타입 주간의 동작 수준 (ADR-015, 11/17~11/23)

화면은 아래 §1의 MVP 경로 **전부**를 만든다. 기능은 목 API(MSW)로 흉내 낸다.

| 기능 | 프로토타입 동작 |
|---|---|
| 데이터 | 실제 칵테일 60개(TheCocktailDB 기반) + 한국어 이름 · 조리법 · 맛 프로필, 가상 사용자 20명(전문가 5), 게시글 40개, 리뷰 · 전문가 노트 · 안주 페어링 |
| 로그인 · 가입 | 목 인증. **데모 계정 전환기**(개발용 떠 있는 버튼: 비회원 / 일반 / 전문가 / 관리자) |
| 도감 검색 · 필터 · 정렬 · 페이지 | MSW가 목 데이터에서 실제로 계산 |
| 즐겨찾기 · 내 바 · 리뷰 · 노트 · 글쓰기 · 댓글 · 좋아요 · 레시피 등록 · 전문가 검증 | MSW 메모리 DB + localStorage 유지 (새로고침해도 남음, "데모 초기화" 버튼) |
| 사진 분위기 추천 | 가짜 진행 단계(업로드 → 분석 → 매칭, 3~6초) + 준비된 결과 세트 중 하나 |
| 말로 찾기 | 문장 속 키워드 ↔ 태그 매칭으로 흉내 |
| 내 재료 추천 | 목 데이터로 실제 매칭 계산 |
| 안주 "다시 추천" | 준비된 페어링 풀에서 무작위 |
| 전문가 신청 · 심사 | 신청 → 관리자 데모 계정으로 승인 → 역할 변경까지 흐름 동작 |
| 테마 · 품질 모드 · 반응형 | **실제 구현** (프로토타입의 핵심) |
| 지연 · 오류 | 개발 도구에서 "느린 네트워크 / 오류 응답" 토글 → 로딩 · 오류 상태 시연 |

### 0.2 후순위 (프로토타입 · 2단계 MVP 모두 제외)

| 후순위 (만들지 않음) | MVP 대체 |
|---|---|
| 알림 `/notifications`, 신고 `POST /reports` | 운영자/관리자가 게시글 숨김만 가능 |
| 북마크, 댓글 좋아요, 대댓글 | 글 좋아요, 1단계 댓글 |
| Q&A 답변 채택 | 전문가 답변을 배지 + 상단 정렬로 강조 |
| 재료 상세 `/ingredients/:slug`, 사용자 프로필 `/u/:handle`, 전문가 목록 `/experts` | 작성자 이름 · 배지만 표시 |
| 번역 수정 제안, 페어링 투표 · 사람이 등록하는 페어링 | AI 페어링 + "다시 추천" |
| 변형 레시피(variant_of) 섹션 | 레시피 작성 시 "원본 칵테일" 연결만 저장 |
| 승격 2단계(좋아요 임계값 → 전문가 2명) | **전문가 1명 검증 → 전문가 검증 배지**. 검증 전 커뮤니티 레시피도 도감에 "커뮤니티" 배지로 노출 |
| 전문가 증빙 파일 업로드 | 텍스트 신청서(경력 · 자격 · 소개) |
| SSE 진행 상태 | 1초 폴링 |
| 글 이미지 여러 장 | 1장 |
| FPS 자동 강등 | 품질 모드 수동 선택 + 단순 auto 규칙 (가장자리 굴절은 디자인 주간이라 D5에 포함) |

## 1. 사이트맵

| 경로 | 화면 | 로그인 | v1 대응 |
|---|---|---|---|
| `/` | 홈 | - | Home |
| `/cocktails` | 도감 목록 (검색 · 필터 · 정렬) | - | Encyclopedia |
| `/cocktails/:slug` | 칵테일 상세 (도감 + 커뮤니티 통합) | - | CocktailDetail 모달 |
| `/ingredients` · `/ingredients/:slug` | 재료 도감 · 재료 상세 | - | 신규 |
| `/recommend` | 추천 (탭: 사진 분위기 / 내 재료 / 말로 찾기) | 일부 | Recommend |
| `/community` | 커뮤니티 홈 (게시판별 최신 · 인기, 전문가 칼럼) | - | 신규 |
| `/community/:board` | 게시판 목록 | - | 신규 |
| `/community/posts/:id` | 게시글 상세 · 댓글 | - | 신규 |
| `/community/write?board=` | 글쓰기 (레시피 게시판은 구조화 레시피 폼) | O | 신규 |
| `/experts` | 전문가 목록 · 소개 | - | 신규 |
| `/experts/apply` | 전문가 인증 신청 | O | 신규 |
| `/u/:handle` | 사용자 프로필 (작성 글 · 리뷰 · 레시피) | - | 신규 |
| `/me` | 내 정보 허브 | O | - |
| `/me/bar` | 내 바 (보유 재료) | O | 내 재료 |
| `/me/favorites` | 즐겨찾기 | O | Favorites |
| `/me/settings` | 프로필 · 테마 · **품질 모드** · 비밀번호 | O | 신규 |
| `/notifications` | 알림 | O | 신규 |
| `/admin/*` | 전문가 신청 심사 · 신고 처리 · 번역 검수 · 게시판 관리 | admin/moderator | 신규 |
| `/login` · `/signup` | 로그인 · 가입 | - | Login · Signup |

상세 페이지는 독립 URL을 기본으로 한다. 목록에서는 expanded 이상 화면에서 오른쪽 미리보기 패널(v1의 split preview 계승)을 제공한다.

## 2. 사용자 등급과 권한

| 행위 | 비회원 | 일반(member) | 전문가(expert) | 운영자(moderator) | 관리자(admin) |
|---|---|---|---|---|---|
| 도감 · 게시글 열람 | O | O | O | O | O |
| 즐겨찾기 · 내 바 · AI 추천 저장 | - | O | O | O | O |
| AI 이미지 추천 | 일 3회 | 일 20회 | 일 50회 | O | O |
| 자유 · 질문 · 후기 · 레시피 글쓰기 | - | O | O | O | O |
| 전문가 칼럼 글쓰기 | - | - | O | - | O |
| 칵테일 평점 · 리뷰 | - | O (일반 평점에 집계) | O (**전문가 평점**에 집계) | O | O |
| 도감 전문가 노트(팁 · 변형 · 역사) | - | - | O | - | O |
| 맛 프로필 보정 제안 | - | - | O | - | O |
| 커뮤니티 레시피 검증(승격 투표) | - | - | O | O | O |
| 안주 추천 등록 | - | O (커뮤니티) | O (전문가) | O | O |
| 기계 번역 수정 제안 | - | O | O (바로 반영) | O (승인) | O |
| 신고 | - | O | O | O | O |
| 게시글 숨김 · 신고 처리 | - | - | - | O | O |
| 전문가 신청 심사 · 역할 변경 | - | - | - | - | O |

모든 판단은 서버 `policy.ts`에서 한다. 프론트의 버튼 숨김은 편의일 뿐 보안이 아니다.

## 3. 전문가 제도

1. **신청** (`/experts/apply`): 활동 분야, 경력 연수, 자격(예: 조주기능사), 소속(선택), 증빙 이미지 1~3장, 자기소개.
2. **심사** (관리자): 승인 시 `role=expert` + `expert_profiles` 생성 + 알림. 거절 시 사유와 함께 알림, 30일 후 재신청 가능.
3. **표시**: 이름 옆 전문가 배지(`--kt-color-expert`) + 직함. 글 · 댓글 · 리뷰에 작성 당시 역할 기준으로 표시.
4. **해제**: 관리자가 해제할 수 있으며, 과거 작성물의 전문가 표시는 유지(역할 스냅샷).
5. 증빙 파일은 관리자만 열람하고, 처리 후 90일 뒤 자동 삭제한다.

## 4. 커뮤니티

### 게시판
| 게시판 | 특징 |
|---|---|
| 자유 | 일반 글 |
| 질문 · 답변 | 전문가 답변은 상단 고정 + 배지. 질문자가 답변 채택 가능 |
| 레시피 공유 | **구조화 레시피 필수**: 재료(재료 사전 자동완성) · 계량 · 잔 · 만드는 법 · 사진. "변형 원본" 칵테일 지정 가능 |
| 시음 후기 | 칵테일 연결 필수 → 해당 칵테일 상세의 "관련 글"에 노출 |
| 전문가 칼럼 | 전문가만 작성. 커뮤니티 홈 상단 노출 |
| 공지 | 관리자 |

### 공통 기능
- 마크다운 본문 + 이미지 첨부(최대 10장), 본문의 칵테일 언급(`[[모히토]]` 자동완성 → `post_cocktails` 연결)
- 댓글 + 1단계 대댓글, 좋아요, 북마크, 신고
- 정렬: 최신 · 인기(좋아요 · 댓글 가중) · 전문가 참여 글
- 필터: "전문가 글만" 토글
- 검색: 제목 · 본문 트라이그램 검색

### 커뮤니티 레시피 → 도감 승격
| 단계 | 조건 | 도감 노출 |
|---|---|---|
| `none` | 게시 직후 | 커뮤니티 게시판에만 |
| `community` | 좋아요 10개 이상 (설정값) | 도감에 **커뮤니티** 배지로 노출, 기본 필터에서는 꺼짐 |
| `expert_verified` | 전문가 2명 검증 (설정값) | 도감에 **전문가 검증** 배지로 노출, 기본 필터 포함 |

## 5. 도감 (커뮤니티 통합)

### 목록 `/cocktails`
- 검색: 한글 · 영문 이름, 재료명 (트라이그램)
- 필터: 출처(공식 · 전문가 검증 · 커뮤니티), 카테고리, 잔, 알코올 여부, 베이스 술, 태그(분위기 · 상황), 맛 슬라이더(단맛 · 신맛 · 도수…), "내 바로 만들 수 있는 것만"
- 정렬: 인기 · 전문가 평점 · 일반 평점 · 이름 · 최신
- 카드: 이미지, 한글 이름(영문 병기), 출처 배지, 전문가/일반 평점 요약
- v1의 알파벳 내비게이션은 "이름순 정렬 + 초성/알파벳 점프"로 대체

### 상세 `/cocktails/:slug` 섹션 순서
1. **히어로**: 이미지(글래스 칩: 즐겨찾기 · 공유), 이름(한/영), 출처 · 알코올 · 잔 배지
2. **평점 분리**: 전문가 ★(n명) / 일반 ★(n명) — `RatingSplit`
3. **맛 프로필**: 레이더 차트. "AI 추정" 또는 "전문가 보정" 표시
4. **재료**: 계량 표시 단위 토글(원문 / ml), 내 바 보유 여부 체크 표시, 부족 재료 강조
5. **만드는 법**: 한국어(AI 번역 표시 + 원문 보기 토글), 수정 제안 버튼
6. **전문가 노트**: 팁 · 변형 · 역사 · 기법 · 대체 재료 (추천순)
7. **변형 레시피**: 이 칵테일을 원본으로 한 커뮤니티/전문가 레시피
8. **안주 페어링**: AI 추천 + 전문가/커뮤니티 추천 통합, 투표, "다른 안주 추천받기"(AI job)
9. **리뷰**: 탭(전문가 / 일반), 내 리뷰 작성 · 수정
10. **관련 글**: 이 칵테일을 언급한 게시글

## 6. 추천 `/recommend`

| 탭 | 동작 | AI |
|---|---|---|
| 사진 분위기 | 이미지 업로드 → job 생성 → 1초 폴링으로 진행 상태 → 분위기 태그 · 설명 + 추천 칵테일 8개 (점수 근거 표시) | 비전 모델 + 임베딩 |
| 내 재료 | 내 바(로그인 시 자동 로드)에서 선택 → "지금 만들 수 있음" / "1개만 더 있으면" 그룹 | 없음 (SQL) |
| 말로 찾기 | "상큼하고 도수 낮은 거" 입력 → 임베딩 검색 | 임베딩만 |

결과 카드 hover/선택 시 왼쪽 미리보기 패널(v1 레이아웃 계승).

## 7. 홈 `/`
- 히어로 + **오늘의 칵테일**(날짜 시드 고정 + "다른 칵테일" 버튼), 리퀴드 글래스 카드
- 인기 칵테일 (popularity_score)
- 전문가 추천 (최근 전문가 평점 상위)
- 커뮤니티 하이라이트 (인기 글 · 새 전문가 칼럼)
- 시즌/상황 태그 바로가기

## 8. API 목록 (v1, 접두사 `/api/v1`)

응답 규칙
- 성공: DTO 그대로 (JSON, camelCase).
- 실패: **RFC 9457 ProblemDetail** (`application/problem+json`) + 확장 필드 `code`. 검증 실패는 `errors: [{ field, message }]` 추가.
- 목록: `?page=0&size=24&sort=popular` → `{ items, page, size, totalElements, totalPages }`.
- 경로 표기 `:slug`는 Spring에서 `{slug}`.
- 아래 표에서 ~~취소선~~ 항목은 후순위(§0).

| 영역 | 메서드 · 경로 |
|---|---|
| 인증 | `POST /auth/signup` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` |
| 메타 | `GET /meta/filters` (카테고리 · 잔 · 태그 · 재료 종류) |
| 칵테일 | `GET /cocktails` · `GET /cocktails/today` · `GET /cocktails/random` · `GET /cocktails/:slug` · `GET /cocktails/:slug/variants` · `GET /cocktails/:slug/related-posts` |
| 리뷰 | `GET /cocktails/:slug/reviews?role=expert\|member` · `PUT /cocktails/:slug/reviews/me` · `DELETE /cocktails/:slug/reviews/me` |
| 전문가 노트 | `GET /cocktails/:slug/notes` · `POST /cocktails/:slug/notes` · `DELETE /notes/:id` · `PUT/DELETE /notes/:id/upvote` |
| 안주 | `GET /cocktails/:slug/pairings` · `POST /cocktails/:slug/pairings/generate` (AI job) · `GET /meals/:id` · ~~`POST /cocktails/:slug/pairings`~~ · ~~`POST /pairings/:id/vote`~~ |
| 번역 제안 | `POST /cocktails/:slug/translation-suggestions` |
| 재료 | `GET /ingredients` · ~~`GET /ingredients/:slug`~~ |
| 추천 | `POST /recommend/ingredients` · `POST /recommend/text` · `POST /recommend/image` (multipart → job) |
| AI 작업 | `GET /ai/jobs/:id` (폴링) · ~~`GET /ai/jobs/:id/events` (SSE)~~ |
| 내 정보 | `GET/PUT /me/bar` · `GET /me/favorites` · `PUT/DELETE /me/favorites/:slug` · `GET/PATCH /me/settings` |
| 커뮤니티 | `GET /boards` · `GET /posts?board=&sort=&expertOnly=&q=&cocktail=` · `POST /posts` · `GET/PATCH/DELETE /posts/:id` · `PUT/DELETE /posts/:id/like` · ~~`PUT/DELETE /posts/:id/bookmark`~~ · ~~`POST /posts/:id/accept/:commentId`~~ |
| 댓글 | `GET/POST /posts/:id/comments` · `PATCH/DELETE /comments/:id` · `PUT/DELETE /comments/:id/like` |
| 레시피 | `POST /recipes` (구조화 레시피 + 게시글 생성) · `POST /recipes/:cocktailId/verify` (전문가) |
| 전문가 | `GET /experts` · `POST /expert-applications` · `GET /expert-applications/me` |
| 사용자 | `GET /users/:handle` · `GET /users/:handle/posts` · `GET /users/:handle/reviews` |
| 신고 · 알림 | `POST /reports` · `GET /notifications` · `POST /notifications/read` |
| 업로드 | `POST /uploads` (이미지) |
| 관리 | `GET /admin/expert-applications` · `POST /admin/expert-applications/:id/{approve\|reject}` · `PATCH /admin/posts/:id` (숨김) · ~~`GET /admin/reports`~~ · ~~`PATCH /admin/reports/:id`~~ · ~~`/admin/translation-suggestions`~~ · ~~`PATCH /admin/users/:id/role`~~ |

**정확한 요청 · 응답 타입은 `frontend/src/shared/api/types.ts`가 기준이다 (ADR-016).** OpenAPI 문서는 2단계에서 springdoc이 `GET /v3/api-docs`(JSON), `/swagger-ui.html`(화면)로 자동 제공한다. 프론트는 `npm run gen:api`로 이 문서에서 TypeScript 타입을 생성한다. **백엔드 DTO가 곧 계약**이다.

후순위 API(§0): `/pairings/:id/vote`, `POST /cocktails/:slug/pairings`(사람 추천), `/translation-suggestions`, `/posts/:id/bookmark`, `/posts/:id/accept/:commentId`, `/comments/:id/like`, `/reports`, `/notifications`, `/experts`, `/users/:handle/*`, `/cocktails/:slug/variants`, `/admin/translation-suggestions`, `/admin/reports`.
