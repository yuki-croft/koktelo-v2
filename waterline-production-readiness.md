# 콕텔로 수면 사이트 실서비스 전환 보고서

분석일 2026-12-01 · 기준 커밋 `325a3fe` · 대상 `frontend/site`, `frontend/src`, 2단계 기능·API 명세

이 문서는 이전 수면 시안에 대한 평가 기록이다. 당시 `frontend/site`는 현재 `page_disign/frontend/site/`에 있다. 지금 만드는 메인 사이트의 코드 위치와 계약은 프로젝트 진입점에서 확인한다. [프로젝트 진입점](README.md)

## 결론

**`frontend/site`의 수면 화면과 인터랙션을 `frontend/src`의 제품 앱에 이식하고, 사용자용 앱은 하나로 운영하는 것을 권장한다.** 수면 사이트는 홈·도감·상세·추천·저널·글쓰기·마이·로그인까지 화면 9개와 공용 내비게이션을 갖췄다. 제품 앱에는 라우터, TanStack Query, API 클라이언트, 타입 계약이 있지만 화면은 자리표시자이고 MSW 핸들러도 비어 있다. 구현된 2단계 백엔드는 현재 작업 트리에 없다. [수면 라우터](page_disign/frontend/site/src/App.tsx#L21) · [제품 앱 라우터](page_disign/frontend/src/app/router.tsx#L20) · [MSW 핸들러](page_disign/frontend/src/mocks/handlers/index.ts#L8) · [ADR-019](page_disign/docs/DECISIONS.md#adr-019--2026-11-24--채택--수면-디자인-확정-사이트를-frontendsite로-다시-만들고-디자인-실험-사이트-삭제-사용자-결정)

첫 검증 범위는 **비회원이 도감에서 잔을 찾고, 상세에서 레시피를 확인한 뒤, 로그인해서 저장하고 마이에서 다시 여는 흐름**이 적합하다. 이 흐름 하나로 수면 UI 이식, 실제 데이터 읽기, 세션과 권한, DB 쓰기, 화면 간 상태 동기화를 검증할 수 있다. 이후 내 재료 추천, 저널, AI 추천을 순차 연결한다. 아래 우선순위는 구현·검증 순서 제안이다. 출시 기능 범위는 2단계 명세를 따른다. [기능 범위](page_disign/docs/FEATURES.md#0-범위) · [실서비스 로드맵](page_disign/docs/ROADMAP.md#2단계--실서비스-구현-프로토타입-이후-일정은-사용자와-확정)

## 1. 화면별 현황과 실서비스 전환 작업

| 영역 | 현재 `frontend/site`의 동작 | 실서비스에 필요한 작업 |
|---|---|---|
| 홈 `/` | 정적 칵테일에서 사진과 소개를 전환하고 도감으로 연결한다. | 오늘의 한 잔과 도감 미리보기를 실제 데이터와 연결한다. 대표 CTA는 도감 탐색 하나로 두고, 추천 진입은 사진 아래의 보조 링크로 배치한다. [홈 코드](page_disign/frontend/site/src/waterline/Drinks.tsx#L15) |
| 도감 `/cocktails` | 브라우저에서 한·영 이름 검색, 기주 필터, 정렬을 수행한다. | 서버 검색에 재료명을 포함하고 필터·정렬·페이지를 URL과 동기화한다. 상세에서 뒤로 오면 검색 결과와 스크롤을 복원한다. [도감 코드](page_disign/frontend/site/src/waterline/Drinks.tsx#L60) · [검색 계약](page_disign/frontend/src/shared/api/types.ts#L245) |
| 상세 `/cocktails/:slug` | 사진, 배수별 재료 분량, 제조법, 맛, 재료 팝업과 즐겨찾기가 있다. 저장은 셸 메모리에만 유지된다. 모르는 slug는 첫 칵테일을 표시한다. | 실제 레시피·저장 상태, 평가·전문가 노트·관련 글·페어링을 연결한다. 본문은 재료 및 만드는 법을 우선하고 추가 정보는 아래에 둔다. 없는 잔은 안내와 도감 복귀 링크를 보여준다. [상세 코드](page_disign/frontend/site/src/waterline/Drinks.tsx#L121) · [저장 상태](page_disign/frontend/site/src/waterline/kit.tsx#L18) · [slug 조회](page_disign/frontend/site/src/data/cocktails.ts#L388) |
| 추천 `/recommend` | 내 재료는 샘플 재료에서 매칭하고, 분위기는 태그 첫 결과를 고른다. 사진은 업로드 프리뷰 뒤 고정된 잔을 보여준다. | 내 바의 재료를 불러와 해당 결과를 ‘지금 만들 수 있음’과 ‘한 가지 부족’으로 표시한다. ‘말로 찾기’는 문장 입력과 해석 근거를 제공한다. 사진 분석은 실제 진행·실패·시간 초과와 대체 경로를 연결한다. [추천 코드](page_disign/frontend/site/src/waterline/Drinks.tsx#L203) · [추천 명세](page_disign/docs/FEATURES.md#6-추천-recommend) |
| 바 저널 `/community`, `/community/posts/:id` | 샘플 게시글 필터, 화면 안의 좋아요와 댓글 추가가 있다. 없는 글 ID는 첫 게시글을 표시한다. | 게시판별 URL, 목록 페이지, 글·댓글 조회와 작성, 좋아요, 작성자 수정·삭제, 관리자 숨김을 연결한다. 없는 글·숨김·권한 부족 상태를 구분한다. [저널 코드](page_disign/frontend/site/src/waterline/Journal.tsx#L28) · [댓글 시연](page_disign/frontend/site/src/waterline/Journal.tsx#L118) · [글 조회](page_disign/frontend/site/src/data/community.ts#L119) |
| 글쓰기 `/community/write` | 제목·본문·미리보기가 있고 제출은 완료 문구를 표시한다. 레시피 재료와 분량은 한 텍스트 필드다. | 게시판 유형에 맞는 검증을 적용한다. 레시피의 재료·계량·잔·제조법을 구조화하고 사진 한 장을 업로드로 연결한다. 실패 시 입력을 유지하고, 성공 응답의 ID로 작성 글을 연다. [편집 코드](page_disign/frontend/site/src/waterline/Journal.tsx#L154) · [커뮤니티 명세](page_disign/docs/FEATURES.md#4-커뮤니티) |
| 마이 `/me` | 샘플 프로필·재료, 현재 세션의 즐겨찾기 목록, 테마·유리 설정을 표시한다. | 내 정보, 즐겨찾기, 편집 가능한 내 바를 계정에 연결한다. 내 바는 추천의 초기 선택과 연동한다. 화면의 테마·품질은 기기에서 즉시 반영하고, 계정 설정과의 우선순위를 정한다. [마이 코드](page_disign/frontend/site/src/waterline/Journal.tsx#L293) |
| 로그인 `/login` 및 역할별 화면 | 예시 계정이 채워지고 제출하면 시연 프로필 링크가 나온다. | 가입·로그인·로그아웃·세션 복원, 로그인 후 원래 화면으로 돌아오기, 역할별 접근 제어를 연결한다. 전문가 신청과 관리자 심사는 마이·운영 영역에서 진입하게 한다. [로그인 코드](page_disign/frontend/site/src/waterline/Journal.tsx#L342) · [사용자 등급과 권한](page_disign/docs/FEATURES.md#2-사용자-등급과-권한) |

## 2. 코드와 데이터 구조 개선

### 제품 앱에 수면 화면 이식

`frontend/src/app`이 라우터·인증 상태·오류 화면을 맡고, 각 기능은 `features/<기능>/`에 페이지·데이터 요청·표시 변환을 둔다. `Shore`와 하단 독은 제품 셸에서 한 번만 렌더링한다. 현재 `Drinks.tsx`와 `Journal.tsx`에 모인 화면은 이식하는 순서에 맞춰 홈·도감·상세·추천·저널·인증 단위로 옮긴다. 첫 릴리스 검증이 끝날 때까지 `frontend/site`는 화면 비교 기준으로 쓰고, 이후 제거 또는 개발 전용 보관을 결정한다. [수면 앱 진입점](page_disign/frontend/site/src/App.tsx#L1) · [제품 앱 진입점](page_disign/frontend/src/app/App.tsx)

```mermaid
flowchart LR
  A[수면 앱 셸과 라우트] --> B[도감·추천·저널 등 기능별 화면]
  B --> C[기능별 Query와 Mutation]
  C --> D[공용 API 클라이언트와 타입 계약]
  D --> E[개발 검증용 MSW]
  D --> F[실서비스 Spring API]
  F --> G[PostgreSQL과 미디어 저장소]
```

- **데이터의 출처.** 칵테일·재료·글·즐겨찾기는 서버 응답과 Query 캐시에서 읽는다. 검색·필터·게시판은 공유 가능한 URL, 편집 중인 문장·팝업·파일 미리보기는 화면 상태로 둔다. API 요청은 `shared/api/client.ts`를 통과시키고, mock과 실제 API에 같은 계약을 적용한다. 배포 빌드에서 MSW가 시작되지 않는지 확인한다. [API 클라이언트](page_disign/frontend/src/shared/api/client.ts#L63) · [MSW 초기화](page_disign/frontend/src/main.tsx#L8)
- **샘플과 계약의 차이.** 수면 도감의 도수 정렬은 `CocktailSort`에 없고, 수면의 단계별 제조법은 계약상 `instructionsKo` 문자열이다. 우선 도감은 지원되는 정렬만 노출하고, 제조법은 원문 순서를 유지해 표시한다. 단계별 데이터가 꼭 필요하면 이식 전에 API 계약을 합의한다. 재료 선택은 이름을 표시하고 값은 재료 slug를 쓴다. [수면 정렬](page_disign/frontend/site/src/waterline/Drinks.tsx#L64) · [API 모델](page_disign/frontend/src/shared/api/types.ts#L205) · [추천 요청 타입](page_disign/frontend/src/shared/api/types.ts#L395)
- **명세 충돌 한 건.** 기능 범위 §0.2는 검증 전 커뮤니티 레시피도 도감에 노출한다고 정한다. 도감 쿼리 타입의 기본값 설명은 검증 상태가 `none`인 커뮤니티 항목을 제외한다. 2단계 §0.2에 맞춰 서버 필터·목 데이터·테스트 기대값을 함께 정리하는 것을 제안한다. [기능 범위](page_disign/docs/FEATURES.md#02-후순위-프로토타입--2단계-mvp-모두-제외) · [쿼리 타입](page_disign/frontend/src/shared/api/types.ts#L252)
- **화면 규칙 공통화.** 하단 독과 안쪽 렌즈, 모서리 곡률, 페이지별 보조 내비게이션, 사진 중앙에 굴절을 두지 않는 구성을 이식 기준으로 삼는다. 수면의 형태·재질은 공용 토큰과 Glass 컴포넌트로 옮기고, 화면별 배치와 밀도는 각 페이지가 소유한다. 재료 팝업은 도감·본문에서 유지하고 ‘내 재료’ 추천의 재료 선택은 토글 동작에 집중시킨다. [수면 셸](page_disign/frontend/site/src/waterline/kit.tsx#L14) · [유리 내비게이션](page_disign/frontend/site/src/waterline/WaterlineNav.tsx#L32) · [Glass 규칙](page_disign/docs/DESIGN_SYSTEM.md#9-리퀴드-글래스-규칙-d-001-7--d-004)
- **주소와 스크롤.** 상세·게시글을 직접 열거나 새로고침해도 배포 서버가 앱 진입점을 돌려주도록 설정하고 `/api/*`와 정적 파일 요청은 별도 처리한다. 없는 경로와 존재하지 않는 리소스에는 안내 화면을 둔다. 새 화면은 상단에서 시작하고, 보조 탭은 현재 위치를 유지하며, 뒤로 가기는 이전 목록 위치를 복원한다. 현재 셸은 경로가 바뀔 때 일괄적으로 상단으로 이동한다. [수면 라우팅과 스크롤](page_disign/frontend/site/src/App.tsx#L9)

## 3. 구현 순서와 단계별 완료 조건

| 순서 | 구현 범위 | 완료 조건 |
|---|---|---|
| 1. 도감 → 로그인 → 저장 | Spring Boot·Flyway·기본 카탈로그 ETL, 수면 셸과 도감·상세 이식, 가입·세션·즐겨찾기·마이. 프론트 개발은 동일 계약의 MSW로 병행한다. | 비회원이 검색한 뒤 상세를 열고 로그인해 한 잔을 저장한다. 새로고침과 재로그인 뒤에도 보인다. 다른 계정에서 섞이지 않고 없는 slug와 만료된 세션을 처리한다. |
| 2. 내 바 → 추천 | 재료 사전과 별칭, 내 바 편집, 보유 재료 기반 추천. 재료 slug를 기준으로 매칭한다. | 내 바를 저장하면 추천에 반영된다. 비회원 선택으로도 추천을 확인할 수 있다. 추천 근거와 빠진 재료를 보여주고, 재료 미선택·결과 없음에서 다음 행동이 명확하다. |
| 3. 저널 → 레시피·전문가 | 게시판·글·댓글·좋아요, 이미지 한 장, 구조화 레시피, 평가·전문가 노트, 전문가 신청·승인·검증, 운영자 숨김. | 등록 완료 후 목록과 상세에 반영된다. 작성자만 수정·삭제할 수 있고, 관리자 숨김은 목록과 직접 접근에 적용된다. 레시피와 게시글 생성은 함께 성공하거나 함께 실패한다. |
| 4. 말·사진·페어링 추천 | 텍스트 추천, 사진의 업로드·분석·매칭, 상세의 안주 페어링과 재추천. 이미지 및 재추천 작업은 기존 job 계약으로 연결한다. | 작업 중 상태를 볼 수 있다. 중복 제출을 막고, 화면을 떠나면 폴링을 멈춘다. 분석 실패나 시간 초과 시 이유와 재시도 또는 재료 추천 경로를 제공한다. 대체 결과는 표시를 구분한다. |
| 5. 배포 검증 | 환경 및 시드 분리, 실제 DB·API 통합 테스트, 기기·브라우저 QA, 모니터링과 복구 확인. | 운영 환경에서 mock 없이 대표 흐름이 통과한다. 오류·응답 시간·추천 작업 실패를 확인할 수 있고 DB와 미디어 복원 및 앱 롤백 절차를 실행해 본다. |

알림, 신고 접수, 게시글 북마크, 대댓글, 재료 상세 페이지, 전문가 목록은 승인된 후순위로 유지한다. 마이의 **칵테일 즐겨찾기**와 운영자의 **글 숨김**은 2단계 범위에 들어간다. [MVP 제외 범위](page_disign/docs/FEATURES.md#02-후순위-프로토타입--2단계-mvp-모두-제외) · [API 목록](page_disign/docs/FEATURES.md#8-api-목록-v1-접두사-apiv1)

## 4. 출시 전 통과 기준

- **오류와 데이터 일관성.** 목록과 상세는 로딩·빈 상태·실패·재시도를 구분한다. 폼은 `ProblemDetail.errors`를 해당 필드에 표시하고 실패 시 입력을 보존한다. 저장·좋아요의 빠른 반복 조작에도 DB와 최종 화면 상태가 일치하는지 확인한다. 세션이 만료되면 진행 위치를 안내하고 재로그인 경로를 준다. [API 응답 규격](page_disign/docs/FEATURES.md#8-api-목록-v1-접두사-apiv1) · [DB 공통 규칙](page_disign/docs/DATABASE.md#공통-규칙)
- **접근성과 모션.** 320px 모바일부터 데스크톱까지 라이트·다크 × 리퀴드·보통·저성능을 확인한다. 하단 독이 키보드 포커스, 화면 마지막 버튼, 모바일 입력을 가리지 않아야 한다. 유리 목록과 재료 팝업은 키보드로 열고 닫을 수 있어야 하며 포커스는 원래 조작으로 돌아온다. 모션 줄이기 모드에서도 선택·진행·성공을 텍스트와 상태로 읽을 수 있어야 한다. [품질 모드](page_disign/docs/DESIGN_SYSTEM.md#8-품질-모드-리퀴드--보통--저성능--자동-감지-d-001-8) · [유리 목록](page_disign/frontend/site/src/waterline/FilterMenu.tsx#L21) · [재료 팝업](page_disign/frontend/site/src/waterline/IngredientGuide.tsx#L13)
- **계정·콘텐츠·업로드.** Spring 세션과 CSRF를 적용하고 읽기·쓰기 권한을 서버에서 검증한다. 게시물 본문을 안전하게 렌더링하고, 업로드의 실제 형식·용량을 서버에서 검사해 재인코딩한다. 추천에 쓴 사진과 공개 게시 사진의 보관 정책을 분리하고, 사진 분석 호출과 업로드의 요청 한도를 정한다. [인증·보안 설계](page_disign/docs/ARCHITECTURE.md#8-인증--보안)
- **미디어·공개 주소.** 샘플에는 외부 칵테일·재료 이미지 URL이 들어 있다. 정식 콘텐츠의 사진 사용 범위와 출처를 확인하고, 제공 가능한 이미지는 운영 저장소에서 크기별로 제공한다. 사진이 없거나 실패한 경우에도 레시피를 읽을 수 있어야 한다. 공개 도감의 검색 유입이 필요하면 프로토타입 `noindex`를 공개 경로에 한해 해제하고, 칵테일별 제목·설명·공유 미리보기·사이트맵을 적용한다. [칵테일 이미지](page_disign/frontend/site/src/data/cocktails.ts#L40) · [재료 이미지](page_disign/frontend/site/src/data/pantry.ts#L48) · [현재 HTML](page_disign/frontend/site/index.html#L2)
- **실제 성능.** 명세 목표인 첫 화면 JS gzip 250kB 미만, 목록 API p95 200ms 미만, 상세 API p95 150ms 미만, 저성능 모드 `backdrop-filter` 0개를 기준으로 측정한다. 정적 빌드에서 초기 JS는 gzip 123.91kB였지만, 사진·글꼴·굴절이 포함된 첫 화면 로딩과 스크롤 품질은 실제 기기에서 측정한다. 화면 이식 때 라우트 단위로 나누고 사진과 글꼴의 네트워크 비용도 함께 본다. [성능 예산](page_disign/docs/ARCHITECTURE.md#9-성능-예산) · [현재 정적 import](page_disign/frontend/site/src/App.tsx#L1)

## 5. 이번 분석의 검증 범위

| 확인 | 결과 |
|---|---|
| `npm run site:build` | 성공. 사이트 JS gzip 123.91kB, CSS gzip 35.30kB. |
| `npm run lint` · `npm run typecheck` | 모두 성공. 타입 검사에 수면 사이트 설정이 포함된다. |
| `npm test` | 6개 파일, 28개 테스트 통과. 수면 사이트의 재료 매칭·재료 설명 테스트 포함. |

화면 차이는 현재 코드와 목 데이터에서 확인했다. 브라우저 기반 사용자 흐름, 실제 Spring API·DB 연결, 단말별 유리 렌더링과 접근성은 이번 분석에서 검증하지 않았다. 제품 경로 이식과 구현 순서는 제안이며 적용 전이다. [타입 검사 설정](page_disign/frontend/tsconfig.json) · [테스트 범위](page_disign/frontend/vitest.config.ts)
