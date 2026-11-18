# v1 기능 · 문구 · 상태 이식 조사

> 작성: GPT · T-0003 · 2026-11-18 · 검토: Claude
>
> 기준: main `756d0db`의 `legacy/koktelo-v1/src/` 전체 56개 파일(JS/JSX 37개, CSS 19개). 이 문서의 `파일:줄`은 이 디렉터리 기준이다. 모든 파일을 정적으로 읽었으며, **v1 실행·외부 API 호출·실기 재현 결과는 아니다**. legacy 원본은 변경하지 않았다.

## 1. 읽는 방법과 화면별 요약

동작 표는 v1의 관찰 기록이다. 버그까지 그대로 이식하라는 뜻은 아니다. v2 대응은 [FEATURES.md](FEATURES.md)의 절을 가리키며, 프로토타입에서는 §0.1의 MSW 동작 수준과 §0.2 제외 범위를 우선한다. 정확한 계약은 `frontend/src/shared/api/types.ts`다. 아래의 수정·설계 제안은 Claude 검토 전까지 미확정이다.

| 화면/영역 | v1 경로 · 핵심 흐름 | v2 대응 | 우선 확인할 점 |
|---|---|---|---|
| 공통 셸 | 헤더 → 도감·추천·즐겨찾기, 로그인/로그아웃, 푸터 | §1 앱 셸, §2 권한 | 로그아웃 전체 새로고침, 모바일 고정 폭, 키보드 접근 |
| 홈 | 첫 글자 m의 8개를 인기 목록으로 표시, 버튼으로 무작위 1개 | §7 `/` | 오늘의 카드 초기 상태가 스켈레톤, 실제 인기 지표 없음 |
| 도감 | 전체 알파벳 데이터 선취득 → 이름·글자·3필터 교집합 → 더보기 | §5 `/cocktails` | U·X 누락, Cocoa 제외, 부분 실패·빈 결과 구분 |
| 상세 | 카드 → 모달, 재료·조리법·번역·즐겨찾기·안주 | §5 상세 URL | 요청 경합, 모달 포커스, 번역·안주 상태 재사용 |
| 사진 추천 | 이미지 선택 → 분위기 → 재료별 검색의 합집합 → 최대 8개 | §6 사진 분위기 | 업로드 검증·중단·빈 결과·실패 고지 누락 |
| 재료 추천 | 재료 선택 → 일치 재료 수 정렬 → 최대 12개 | §6 내 재료, §1 `/me/bar` | “만들 수 있음”이 실제 완전 일치가 아님 |
| 즐겨찾기 | 비회원 안내 / ID별 상세 병렬 조회 → 카드 | §1 `/me/favorites`, §8 내 정보 | 일부 조회 실패·순서·세션 변경 |
| 인증 | localStorage 계정 + 500ms 연출, 성공하면 홈 | §0.1 목 인증, §2, §8 인증 | 로그인 오류 문자열 결함, 안전한 데모 저장·복귀 목적지 |
| 통신·스타일 | 외부 API 직접 호출, 세션 캐시·재시도, 다크 전용 CSS | §0.1, §8, 디자인 토론 | 실패를 빈 데이터로 축약, 모바일·접근성·모션 감소 |

동작 항목은 아래 101개다. 사용자 문구는 §3, 결함·위험은 §4, **대응 없음**과 설계 확인 항목은 §5에 별도로 모았다.

## 2. 동작 이식 체크리스트

### 2.1 공통 셸 (P)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| P001 | 라우터 | 홈·도감·추천·즐겨찾기·로그인·가입의 6경로 | URL 진입 | `App.jsx:13` | 별도 404·보호 라우트 없음 | §1 | 옛 URL 리다이렉트 대응 없음 |
| P002 | 부트 | StrictMode, BrowserRouter, AuthProvider | 앱 시작 | `main.jsx:8` | 저장소 파싱 예외가 시작을 막을 수 있음 | §0.1, §8 인증 | v2 프로바이더 구현 계승 |
| P003 | 레이아웃 | 헤더·Outlet·푸터 공통 배치 | 모든 경로 | `components/common/Layout.jsx:9` | 페이지별 셸 분기 없음 | §1 | 모바일 독으로 변경 예정 |
| P004 | 헤더 | 로고 홈 이동, 3링크, 현재 경로 정확 일치 강조 | 클릭·경로 변경 | `components/common/Header.jsx:10` | 자식 경로 활성화·aria-current 없음 | §1 | 목적지 실제 연결 필요 |
| P005 | 헤더 인증 | 비회원 로그인 / 회원 이름·로그아웃 | 인증 변경·로그아웃 | `components/common/Header.jsx:18` | logout 후 전체 reload | §0.1, §2 | 상태 전환으로 대체 검토 |
| P006 | 푸터 | 내부 3링크·외부 리소스·팀 링크 | 링크 클릭 | `components/common/Footer.jsx:18` | 내부 a는 reload, 팀 링크 일부 href 없음 | 대응 없음(푸터 상세) | 새 탭 외부 링크 rel 있음 |

### 2.2 홈 (H)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| H001 | 홈 초기 로드 | 목록 로딩 동안 전체 홈 스켈레톤 | 마운트 | `pages/Home.jsx:17` | 오늘 추천과 인기 목록의 상태가 결합됨 | §7, §0.1 지연 | 영역별 상태 분리 검토 |
| H002 | 히어로 | 추천·도감으로 두 가지 이동 | CTA 클릭 | `pages/Home.jsx:76` | Link 안 Button 중첩 | §7 | 주 행동 하나를 강조하는 D-005 기준 |
| H003 | 인기 조회 | m으로 시작하는 목록 중 앞 8개 | useHomeData 마운트 | `hooks/useHomeData.js:19` | 통계적 인기 아님, 실패 console만 | §7 인기 | v2 popularity 기준으로 교체 |
| H004 | 오늘 추천 | 무작위 1개 요청, 버튼 재실행 | 추천받기 | `hooks/useHomeData.js:30` | 최초 자동 요청 없음, 실패 후 빈 카드 | §7 오늘의 칵테일 | 날짜 시드 고정은 v2 신규 |
| H005 | 오늘 상태 | 요청 중 버튼 disabled, 없으면 큰 스켈레톤 | 초기·요청·실패 | `pages/Home.jsx:105` | 유휴·실패도 로딩처럼 보임 | §7, §0.1 | B002 |
| H006 | 오늘 상세 | 이름·사진·분류·잔·레시피 보기 | 추천 성공·CTA | `pages/Home.jsx:117` | 주 이미지 대체 처리 없음 | §5 상세, §7 | 모달→독립 URL |
| H007 | 인기 목록·상세 | 8카드, 전체 보기, 상세 모달 | 카드·전체 보기 | `pages/Home.jsx:159` | 빈 목록의 설명·재시도 없음 | §5, §7 | Card/Grid 공통 동작 참조 |

### 2.3 도감 (E)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| E001 | 메타 로드 | 카테고리·잔·알코올 목록 병렬 조회 | 마운트 | `hooks/useEncyclopediaData.js:40` | 한 요청 예외 시 묶음 실패, console만 | §5 목록, §8 메타 | 메타 오류 별도 상태 필요 |
| E002 | 전체 데이터 | 24글자별 조회 병렬 실행, ID 중복 제거 | 마운트 | `hooks/useEncyclopediaData.js:55` | 실패가 []로 돌아오면 불완전 목록 | §5, §8 페이지 API | v2 서버 계산·페이지 |
| E003 | Cocoa 제외 | 목록·카테고리 선택지에서 제거 | 조회·선택지 생성 | `hooks/useEncyclopediaData.js:65`; `pages/Encyclopedia.jsx:101` | 데이터는 정확 일치, 선택지는 소문자 비교 | 대응 없음 | 제품 요구인지 확인 |
| E004 | 이름 검색 | 입력마다 영문 이름 부분 일치 | onChange | `hooks/useEncyclopediaData.js:76` | 공백 여부 확인과 실제 검색문자 trim 불일치 | §5 한/영·재료 검색 | 디바운스 사용 안 함 |
| E005 | 필터 표시 | 3필터 패널 열기·접기 | 필터 버튼 | `pages/Encyclopedia.jsx:73` | 접어도 값 유지 | §5 목록 | 숨은 활성 조건 표시 유지 |
| E006 | 필터 교집합 | 카테고리·잔·알코올 조건을 로컬 적용 | select 변경 | `hooks/useEncyclopediaData.js:74` | API 표시 값은 원문, 전체 초기값 "" | §5 목록 | 필터 초기화 단일 버튼 없음 |
| E007 | 활성 개수 | 선택된 3필터의 수 표시 | 필터 변경 | `hooks/useEncyclopediaData.js:114` | 검색·글자 조건은 개수 제외 | §5 목록 | 개수 정의 확정 필요 |
| E008 | 글자 점프 | 전체 + A~Z 중 U·X 제외, 눌림 상태 | 글자 클릭 | `pages/Encyclopedia.jsx:14` | U·X로 시작하는 항목 전수 조회에서도 누락 | §5 초성/알파벳 점프 | B003 |
| E009 | 목록 로딩 | 공통 그리드 8스켈레톤 | 최초 조회 | `components/cocktail/CocktailGrid.jsx:20` | 필터링은 동기라 별도 로딩 없음 | §0.1, §5 | 스크린리더 상태 안내 없음 |
| E010 | 빈 결과 | 검색→필터→글자→일반 순서로 메시지 선택 | 결과 0 | `pages/Encyclopedia.jsx:170` | 네트워크 실패도 일반 빈 결과로 보일 수 있음 | §5, §0.1 오류 | §3 문구 참조 |
| E011 | 상세 보강 | 부분 카드로 모달 열고 필요 시 상세 조회 | 카드 클릭 | `hooks/useEncyclopediaData.js:98`; `pages/Encyclopedia.jsx:43` | 늦은 응답이 모달 재개방·내용 역전 가능 | §5 상세 URL | B005 |
| E012 | 조건 수명 | 검색·필터·글자는 페이지 local state | 경로 이동·재진입 | `hooks/useEncyclopediaData.js:13` | URL·뒤로가기·새로고침 복원 없음 | 대응 없음(보존 정책) | D-002/003 입력 |

### 2.4 카드 · 그리드 · 상세 (C)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| C001 | 카드 | 사진·분류·영문 이름·알코올 배지 | 카드 렌더 | `components/cocktail/CocktailCard.jsx:19` | lazy 이미지 실패 대체 없음 | §5 목록 | 새 카드 표현은 D-007 |
| C002 | 카드 열기 | article role=button, tabIndex=0, 클릭 상세 | 클릭·포커스 | `components/cocktail/CocktailCard.jsx:19` | Enter/Space 핸들러 없음 | §5 | B006 |
| C003 | 카드 즐겨찾기 | 회원에게만 하트, 카드 클릭 전파 중단 | 하트 클릭 | `components/cocktail/CocktailCard.jsx:11` | 비활성 하트는 hover까지 opacity 0 | §2, §8 내 정보 | 터치·키보드 발견성 문제 |
| C004 | 더보기 | 처음 24개, 버튼마다 16개, 데이터 변경 시 24 복원 | 더보기·필터 변경 | `components/cocktail/CocktailGrid.jsx:12` | 무한 스크롤 아님, 메모리 전체 데이터 | §8 페이지(size24) | 16개 증가폭 대응 없음 |
| C005 | 모달 상태 | 열린 값·선택 칵테일 저장·닫기 | 공통 훅 호출 | `hooks/useCocktailModal.js:3` | 요청과 수명 연결 없음 | §5 독립 상세 URL | v2 기본 모달 이식 안 함 |
| C006 | 모달 인터랙션 | 배경·X·Escape로 닫기, body scroll 잠금 | 열기·닫기 | `components/common/Modal.jsx:14` | dialog 속성·포커스 가두기·복귀·배경 inert 없음 | §5 상세, 대응 없음(모달 상세) | B007 |
| C007 | 상세 메타 | 이름·사진·분류·잔·알코올·찜 버튼 | 상세 표시 | `components/cocktail/CocktailDetail.jsx:17` | null이면 아무것도 표시 안 함 | §5 상세 | 한글 매핑 실패 시 원문 |
| C008 | 재료 | 최대 15개, 계량 없으면 숨김, 실패 이미지만 제거 | 상세 표시 | `api/cocktail.js:123`; `components/cocktail/CocktailIngredients.jsx:11` | 재료가 없으면 섹션 전체 숨김 | §5 상세 재료 | ml 전환·내 바는 v2 신규 |
| C009 | 번역 | 한국어 필드 우선, 없으면 번역 버튼→결과 대체 | 번역 클릭 | `components/cocktail/CocktailInstructions.jsx:18` | 번역 실패도 원문 반환 후 완료 취급 | §5 만드는 법 | v2 한국어 기본+원문 토글 |
| C010 | 미리보기 | 축약 상세·찜·재료·영문 조리법, 안주 없음 | 추천 결과 hover | `components/cocktail/CocktailDetailPreview.jsx:17` | 번역 함수·표시 조건 선언됐지만 버튼 없음 | §1 expanded preview, §6 | 목록 preview v2 확장 |
| C011 | 안주 생성 | AI 추천 3개 → 각 음식명/대체어 순차 검색 | AI 안주 추천받기 | `components/cocktail/FoodPairingSection.jsx:23` | 오류 console만, []는 빈 카드 영역 | §5 페어링, §0.1 | 준비된 풀·다시 추천 |
| C012 | 안주 카드 | 한/영 이름·추천 이유, 음식 매칭 없으면 아이콘 | 추천 완료 | `components/cocktail/FoodPairingSection.jsx:80` | 매칭 없으면 레시피 버튼 없음 | §5 페어링 | 대체 콘텐츠 이유 설명 검토 |
| C013 | 안주 상세·재생성 | 한 번에 한 레시피 확장, 최대20재료·영문 조리법·선택 영상, 다시 추천 시 초기화 | 보기·접기·다시 추천 | `components/cocktail/FoodPairingSection.jsx:104` | recipe prop 바뀌어도 기존 결과 초기화 안 함 | §5 페어링, §8 meals | 영상 링크 새 탭 |

### 2.5 즐겨찾기 (F)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| F001 | 비회원 | 로그인 필요 안내·이동 버튼 | 비회원 진입 | `pages/Favorites.jsx:18` | auth 초기 로딩 고려 안 해 안내 깜박임 가능 | §1, §2 | 복귀 목적지 없음 |
| F002 | 회원 조회 | 저장 ID별 상세 병렬 조회, 순서 유지 | 회원·목록 변경 | `hooks/useFavoritesData.js:15` | null 제거, 부분 실패 고지 없음 | §8 GET /me/favorites | 요청 취소 없음 |
| F003 | 헤더·진짜 빈 상태 | 로드된 개수, 저장 ID 0이면 도감 CTA | 데이터 변경 | `pages/Favorites.jsx:45` | 저장 수와 표시 수가 다를 수 있음 | §1 즐겨찾기 | §3 문구 |
| F004 | 조회 실패 빈 상태 | ID는 있는데 결과0이면 오류 안내 | 모든 상세 조회 실패 | `pages/Favorites.jsx:68` | 실제 빈 결과·삭제 데이터·통신 실패 혼재 | §0.1 오류, §8 | 재시도 버튼 없음 |
| F005 | 해제·상세 | 카드 하트 즉시 해제, 상세 모달 공통 | 하트·카드 클릭 | `pages/Favorites.jsx:64` | 목록 재조회·모달 선택 상태 경합 가능 | §5, §8 내 정보 | optimistic 갱신은 v2 설계 |

### 2.6 추천 공통 (R)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| R001 | 추천 진입 | AI 분석 기본, 재료별 탭 | 페이지 마운트 | `pages/Recommend.jsx:12` | 탭 URL 없음 | §6 사진/재료/말로 | 말로 찾기는 v2 신규 |
| R002 | 탭 수명 | 활성 탭만 마운트 | 탭 전환 | `pages/Recommend.jsx:28` | 파일·결과·비회원 재료 선택 소실 | 대응 없음(상태 보존) | B010 |
| R003 | 탭 접근성 | tablist·tab·aria-selected | 선택 | `components/recommend/RecommendTabs.jsx:19` | 화살표·roving tabindex·tabpanel 연결 없음 | §6 | v2 DS 탭 필요 |
| R004 | 분할 레이아웃 | 결과 전에도 왼쪽 미리보기/스켈레톤 노출 | 추천 진입 | `components/recommend/AiTab.css:24` | 600px 고정 열, 모바일 분기 없음 | §1 expanded preview | 작은 폭은 단일 흐름 제안 |
| R005 | 미리보기 선택 | 첫 결과 자동, 나머지는 mouseenter | 결과·hover | `components/recommend/AiTab.jsx:89`; `components/recommend/IngredientsTab.jsx:83` | 터치·키보드 동등 선택 없음 | §6 hover/선택 | B011 |
| R006 | 결과 상세 | 카드 클릭 공통 상세 모달 | 결과 클릭 | `pages/Recommend.jsx:33` | 탭 변경과 별개 모달 state 유지 | §5 상세, §6 | URL·뒤로가기 설계 필요 |

### 2.7 사진 분위기 추천 (A)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| A001 | 파일 선택 | accept=image/*, FileReader dataURL 미리보기 | 파일 input | `components/recommend/AiTab.jsx:24` | 실제 형식·크기·읽기 실패 검증 없음 | §6 사진, §8 업로드 | B012 |
| A002 | 드롭 | 첫 파일의 image MIME이면 선택 | dragover·drop | `components/recommend/AiTab.jsx:40` | 무효 형식은 아무 안내 없이 무시 | §6 | picker와 검증 불일치 |
| A003 | 삭제 | 파일·미리보기·분석·결과 제거 | 이미지 삭제 | `components/recommend/AiTab.jsx:52` | 이미 시작한 요청 중단 안 됨 | §6 | B013 |
| A004 | 분석 시작 | 파일 Base64 변환→분위기 API | 이미지 분석 | `components/recommend/AiTab.jsx:60` | 파일 없으면 return, 중복 요청 UI 제한 | §6, §0.1 진행 단계 | v1은 단일 loading |
| A005 | 분위기 표시 | description·mood 태그·cocktailType | 분석 완료 | `components/recommend/AiTab.jsx:163` | DTO 검증 없어 mood 비배열이면 렌더 위험 | §6 | 데모 영어 문구도 노출 |
| A006 | 후보 매칭 | suggestedIngredients 각각 검색 후 합집합·ID 제거 | 분위기 응답 | `components/recommend/AiTab.jsx:70` | 여러 재료의 전부 일치 아님, 순서 편향 | §6 점수·근거 | 점수 표시 v2 신규 |
| A007 | 상세 보강 | 앞8개 ID 상세 병렬 조회, null 제거 | 후보 생성 | `components/recommend/AiTab.jsx:75` | 최대8개보다 적어도 고지 없음 | §6 8개 | 부분 실패 구분 필요 |
| A008 | 상태 표시 | 분석/검색 중 미리보기 라벨, 버튼 스피너 | 요청 상태 | `components/recommend/AiTab.jsx:101` | idle도 스켈레톤, 단계별 진행 없음 | §0.1 업로드→분석→매칭 | 한 주 행동 유지 |
| A009 | 빈·오류 | catch console.error, 결과>0일 때만 목록 표시 | 실패·0개 | `components/recommend/AiTab.jsx:83`; `components/recommend/AiTab.jsx:181` | 분석은 있으나0개면 재분석 CTA도 사라짐 | §0.1 오류, §6 | B014 |
| A010 | 재선택·반복 | 새 파일 선택 시 기존 분석/결과 초기화 | input·drop | `components/recommend/AiTab.jsx:30` | 이전 요청 응답이 새 선택을 덮을 수 있음 | §6 | 요청 key/중단 설계 필요 |

### 2.8 내 재료 추천 (I)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| I001 | 재료 목록 | 외부 목록 조회 후 이름 배열 | 마운트 | `components/recommend/IngredientsTab.jsx:28` | 실패 console만, 로딩·오류 안내 없음 | §8 ingredients | 사전 목 데이터 |
| I002 | 선택 복원 | 회원 저장 재료가 1개 이상일 때 local 선택 복사 | auth·myIngredients 변경 | `components/recommend/IngredientsTab.jsx:32` | 저장 []·로그아웃 시 local 선택 안 지움 | §6, §8 /me/bar | B015 |
| I003 | 검색 | 영문 재료 부분 일치, 앞50개만 표시 | 검색 입력 | `components/recommend/IngredientsTab.jsx:90`; `components/recommend/IngredientsTab.jsx:133` | 더보기 없음, 검색 전 나머지는 숨김 | §6, §8 ingredients | 50개 제한 대응 없음 |
| I004 | 재료 토글 | aria-pressed, 썸네일·체크·선택 표시 | 재료 클릭 | `components/recommend/IngredientsTab.jsx:47` | 회원이면 매 클릭 즉시 저장 | §6, §8 /me/bar | 저장 시점 설계 확인 |
| I005 | 선택 요약·해제 | 선택 개수, 전체 해제 | 선택·해제 | `components/recommend/IngredientsTab.jsx:57`; `components/recommend/IngredientsTab.jsx:160` | 결과는 이전 검색 상태로 남음 | §6 | 입력과 결과 불일치 안내 없음 |
| I006 | 실행 제어 | 0개/로딩이면 찾기 disabled | 칵테일 찾기 | `components/recommend/IngredientsTab.jsx:62`; `components/recommend/IngredientsTab.jsx:167` | 실패 시 console만 | §6, §0.1 | 비회원도 조회 가능 |
| I007 | 매칭·정렬 | 선택 재료별 합집합→겹치는 수 내림차순 | 검색 실행 | `components/recommend/IngredientsTab.jsx:67` | 부족 재료 존재해도 “만들 수 있는” 목록 | §6 지금 가능/1개 부족 | B016 |
| I008 | 후보 상세 | 앞12개 상세 병렬 조회·첫 미리보기 | 매칭 완료 | `components/recommend/IngredientsTab.jsx:78` | 최대12개, 더보기·부족수 없음 | §6 | v2 그룹별 결과 계약 |
| I009 | 결과·게스트 안내 | 양수 결과 때만 제목·목록, 게스트 저장 안내 | auth·결과 변경 | `components/recommend/IngredientsTab.jsx:113`; `components/recommend/IngredientsTab.jsx:178` | 0개·오류 전용 메시지 없음 | §6, §0.1 | 빈 상태 CTA 설계 필요 |

### 2.9 인증 · 저장 (U)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| U001 | 로그인 검증 | 이메일 필수·형식, 비밀번호 필수 | submit | `pages/Login.jsx:20` | 브라우저 email 검증이 먼저 개입 가능 | §8 인증 | 서버 검증은 없음 |
| U002 | 로그인 실행 | 500ms 후 저장 계정 대조, 성공 홈 이동 | 검증 통과 | `pages/Login.jsx:37` | try/finally 없음, returnTo 없음 | §0.1 목 인증, §8 | 실패 배너 B001 |
| U003 | 가입 검증 | 이름2자·이메일·비밀번호6자·동일 확인 | submit | `pages/Signup.jsx:22` | trim·최대 길이·대소문자 정규화 없음 | §8 인증 | v2 정책 별도 계약 필요 |
| U004 | 가입 실행 | 500ms 후 중복 검사·계정 저장·자동 로그인 | 검증 통과 | `pages/Signup.jsx:53` | 저장소 실패 시 loading 복구 없음 | §0.1, §8 인증 | 중복은 영문 메시지 |
| U005 | 인증 복원 | current user→재료·즐겨찾기 불러오기 | Provider 마운트 | `context/AuthContext.jsx:21` | JSON 오류 복구 없음, loading은 소비 화면에서 일부 무시 | §8 GET /auth/me | 로그인 상태 검증 아님 |
| U006 | 로그인·가입 부작용 | 사용자 목록 상태 설정, 신규는 빈 목록 | login·signup | `context/AuthContext.jsx:31` | 외부 계정 변경 이벤트 수신 없음 | §0.1 | 데모 계정 전환기 신규 |
| U007 | 로그아웃 | current user 제거·메모리 목록 비움 | logout | `context/AuthContext.jsx:53` | 사용자별 저장 목록은 유지 | §8 POST /auth/logout | 헤더 reload 별도 |
| U008 | 회원 재료 저장 | 회원일 때만 저장·state 갱신 | 선택 변경 | `context/AuthContext.jsx:60` | 비회원은 저장 안 함 | §8 GET/PUT /me/bar | guest 임시 선택 가능 |
| U009 | 즐겨찾기 저장 | ID 있으면 제거, 없으면 추가·계정별 저장 | 하트 | `context/AuthContext.jsx:67`; `utils/storage.js:89` | 비회원 return [], 오류 복구 없음 | §8 favorites | 동일 탭 즉시 반영 |
| U010 | 계정 데이터 | 이메일 정확 일치, Date.now ID, 평문 비밀번호 | createUser·validateUser | `utils/storage.js:21` | 데모 전용 구조, 인증으로 재사용 금지 | §0.1 목 인증 | B017 |
| U011 | 인증 유틸 | Provider 밖 useAuth 오류, 이메일 정규식·비번 길이 검사 | 훅·폼 호출 | `context/useAuth.js:4`; `utils/helpers.js:65` | 정규식은 포괄 검증 아님 | §8 인증 | 유틸 전체 목록은 N012 |

### 2.10 API · 데이터 처리 (N)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| N001 | CocktailDB 래퍼 | 이름·글자·ID·랜덤·재료/분류/잔/알코올·메타 API | 각 기능 요청 | `api/cocktail.js:57` | 직접 외부 통신, 실패를[]/null로 축약 | §8 cocktails/meta | v2 MSW→client→query |
| N002 | Cocktail 캐시 | URL별 sessionStorage, random 제외 | fetchWithCache | `api/cocktail.js:9` | TTL 없음, JSON.parse가 try 밖 | §0.1, §8 | v2 Query 캐시 규칙 필요 |
| N003 | Cocktail 재시도 | 8초 타임아웃, 최대4회, 1·2·4초 지연 | fetch 실패 | `api/cocktail.js:19` | 실패 응답과 빈 데이터 구분 소실 | §0.1 오류, §8 ProblemDetail | HTTP별 재시도 구분 없음 |
| N004 | 재료 정규화 | ingredient1~15 trim·공백 제외, measure 병기 | 상세 데이터 | `api/cocktail.js:123` | 재료 이미지 URL 인코딩, 원문 단위 유지 | §5 재료, §8 DTO | ingredient slug 변환 필요 |
| N005 | MealDB 래퍼 | 이름·ID·카테고리·랜덤·첫 검색 성공 결과 | 페어링 | `api/meal.js:55` | 매칭0개는 null, cache/random 예외 | §8 meals/pairings | 외부 ETL은 2단계 |
| N006 | Meal 복구·재료 | 최대3회·8초, 20재료·small 이미지 | 조회·재료 추출 | `api/meal.js:9`; `api/meal.js:96` | 캐시 파싱·실패 축약은 Cocktail과 유사 | §0.1, §8 | 공통 오류 분리 필요 |
| N007 | 이미지 AI | env 키 없으면 데모, 있으면 이미지+프롬프트 | analyzeImageMood | `api/gemini.js:3` | MIME을 image/jpeg로 고정, 요청 중단·기한 없음 | §6, §0.1 목 분석 | 실제 AI 호출은 이번 주 제외 |
| N008 | AI 파싱·폴백 | 응답에서 JSON 추출, catch면 무작위 데모 | AI 실패·파싱 실패 | `api/gemini.js:56`; `api/gemini.js:208` | 실패가 성공처럼 보임, 구조 검증 없음 | §0.1 결과 세트·오류 토글 | B018 |
| N009 | 안주 AI | 음식3개 JSON, 실패 시6종 중3종 | recommendFoodPairings | `api/gemini.js:68`; `api/gemini.js:245` | 데모는 칵테일 이름 미사용, 무작위 sort | §5, §0.1 | 추천 근거의 출처 명시 검토 |
| N010 | 번역 API | 키 없거나 실패하면 입력 원문 반환 | translateToKorean | `api/gemini.js:150` | 성공/실패 신호 구분 없음 | §5 만드는 법 | 한국어 목 콘텐츠 우선 |
| N011 | 한글 매핑 | 분류11·잔19·알코올3 원문→한국어 | 상세 렌더 | `constants/cocktailMappings.js:3` | 카드·필터는 일부 원문 유지 | §5 한국어·영문 | DTO 표시명 일관성 필요 |
| N012 | 미사용 유틸 | debounce·throttle·날짜·축약·shuffle·대문자·random, 단일 안주 호환 함수 | 현재 호출 없음 | `utils/helpers.js:5`; `api/gemini.js:203` | isGeminiConfigured는 import만 있고 실행 없음 | 대응 없음(미사용 코드) | 존재만으로 제품 기능으로 세지 않음 |

### 2.11 스타일 · 반응형 · 접근성 (V)

| ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응 | 비고 |
|---|---|---|---|---|---|---|---|
| V001 | 전역 스타일 | 다크 배경·오렌지 포인트·Inter·1200px 컨테이너 | 전역 CSS | `index.css:1` | 라이트·품질 모드 없음 | §0.1 테마·품질 | v2 합의 토큰을 사용 |
| V002 | 셸 폭 | fixed 헤더56px, 3열 내비·auth, 푸터 가로 묶음 | 작은 viewport | `components/common/Header.css:1`; `components/common/Footer.css:1` | 모바일 변경 규칙 없음 | §0.1 반응형, §1 | 고정 치수 위험, 실기 미확인 |
| V003 | 홈 배치 | 1fr+480px, 카드590px, 인기4열 | 홈 | `pages/Home.css:1` | media query 없음, 작은 폭 넘침 위험 | §7, §0.1 | B019 |
| V004 | 도감·인증 배치 | 필터3개 flex/min160, 인증 max420px | 필터·인증 | `pages/Encyclopedia.css:1`; `pages/Auth.css:1` | 도감 필터 wrap·폭별 분기 없음 | §5, §0.1 | 실제320부터 점검 |
| V005 | 추천 배치 | 고정600px preview열, 이미지400×300, 칩 목록300px 스크롤 | 추천·업로드 | `components/recommend/AiTab.css:24`; `pages/Recommend.css:127` | media query 없음, 선택 영역 안팎 스크롤 | §6, §0.1 | 모바일 단계 흐름 필요 |
| V006 | 상세·안주 | 상세 사진200px, 안주3열·카드360px 높이 | 상세 | `components/cocktail/CocktailDetail.css:1` | 긴 이름·작은 폭·큰 글자 확대 위험 | §5, §0.1 | 정적 추론, 재현 미실행 |
| V007 | 카드·모달 스타일 | 카드hover이동/사진확대, modal90vh·내부스크롤 | hover·상세 | `components/cocktail/CocktailCard.css:1`; `components/common/Modal.css:1` | hover 전용 하트, 모달 안 긴 내용 | §5, D-007 | 기능 접근성과 외형 분리 |
| V008 | 로딩·모션 | shimmer·spin·fade·slide, 스켈레톤 aria-hidden | 로딩·진입 | `components/cocktail/CocktailDetailSkeleton.jsx:10`; `components/cocktail/CocktailDetailSkeleton.css:1` | 전체19CSS에 reduced-motion 없음 | §0.1, D-006 | B020 |
| V009 | Input | label·아이콘·에러 텍스트·fullWidth | 폼 | `components/common/Input.jsx:22` | htmlFor/id·aria-invalid/설명 연결 없음 | §0.1, §8 검증 오류 | B021 |
| V010 | Button | primary/secondary/ghost·3크기·아이콘·스피너·disabled | 버튼 동작 | `components/common/Button.jsx:25`; `components/common/Button.css:1` | loading 시 이름 사라짐, aria-busy 없음 | §0.1, D-007 | B022 |

## 3. 사용자에게 보이는 문구 목록

아래는 코드에 고정된 화면 텍스트·상태 안내·입력 힌트·접근 가능한 이름이다. 문장 속 `{…}`는 실제 동적 값이다. API가 제공하는 모든 칵테일명·재료명·조리법·분류·사용자 이름은 데이터 콘텐츠이며 개별 문자열 전수 전사는 하지 않는다. 로딩이 스피너/스켈레톤뿐인 경우 **문구 없음**으로 기록했다. v2에서도 이 문구를 그대로 쓸지는 D-003에서 결정한다.

| 화면 | 고정 문구 · 동적 템플릿 | 출처 |
|---|---|---|
| 헤더 | `Koktelo`, `도감`, `추천`, `즐겨찾기`, `로그인`, `로그아웃` | `components/common/Header.jsx:10` |
| 푸터 | `Koktelo`, `오늘의 나에게 딱 맞는 칵테일을!`, `탐색`, `칵테일 도감`, `칵테일 추천`, `칵테일 즐겨찾기`, `외부 리소스`, `Google AI Studio`, `TheCocktailDB`, `TheMealDB`, `Frontend Project 06 Team`, `짱구`, `Choe`, `young` | `components/common/Footer.jsx:10` |
| 홈 히어로 | `나에게 딱 맞는 칵테일을 발견하세요`, `오늘의 나에게 딱 맞는 칵테일을!`, `더 많은 추천`, `칵테일 도감` | `pages/Home.jsx:76` |
| 오늘 카드 | `Today's Pick!`, `버튼을 눌러 랜덤 칵테일을 확인하기`, `추천받기`, `레시피 보기` | `pages/Home.jsx:102` |
| 인기 | `인기 칵테일`, `모두가 사랑하는 클래식`, `전체보기`, 상세 모달 제목 `칵테일 상세정보` | `pages/Home.jsx:159` |
| 홈 로딩 | 문구 없음(전체/오늘 스켈레톤, 추천 버튼 아이콘 회전) | `pages/Home.jsx:17` |
| 도감 헤더 | `칵테일 도감`, `{n}개의 칵테일 레시피를 탐험하세요`(0개면 개수 접두어 없음) | `pages/Encyclopedia.jsx:55` |
| 도감 컨트롤 | `칵테일 검색...`, `필터`, `{활성필터개수}`, `카테고리`, `전체 카테고리`, `잔 종류`, `전체 잔`, `알코올 유형`, `전체 유형`, `전체`, `A`…`Z`(U·X 제외), aria `알파벳 필터` | `pages/Encyclopedia.jsx:65` |
| 도감 빈 상태 | `"{검색어}"에 대한 칵테일을 찾을 수 없습니다`, `선택한 필터에 맞는 칵테일이 없습니다`, `"{대문자글자}"로 시작하는 칵테일이 없습니다`, `칵테일을 찾을 수 없습니다` | `pages/Encyclopedia.jsx:170` |
| 그리드 | 기본 빈 메시지 `No cocktails found`, `더보기`, 로딩 문구 없음(8스켈레톤) | `components/cocktail/CocktailGrid.jsx:8` |
| 카드 하트 | aria `Remove from favorites` / `Add to favorites` | `components/cocktail/CocktailCard.jsx:36` |
| 상세/미리보기 하트 | aria `찜 해제` / `찜하기` | `components/cocktail/CocktailDetail.jsx:43`; `components/cocktail/CocktailDetailPreview.jsx:63` |
| 상세 재료·번역 | `재료`, `만드는 방법`, `번역`, `번역 중...` | `components/cocktail/CocktailIngredients.jsx:15`; `components/cocktail/CocktailInstructions.jsx:32` |
| 미리보기 번역 | `재료`, `만드는 방법`, `번역 중...`(번역을 실행할 UI 없음) | `components/cocktail/CocktailDetailPreview.jsx:88` |
| 안주 시작·진행 | `추천 안주`, `AI 안주 추천받기`, `AI가 어울리는 안주를 찾고 있습니다...` | `components/cocktail/FoodPairingSection.jsx:58` |
| 안주 결과 | `{한국어 음식명}`, `({영어 음식명})`, `{추천 이유}`, `레시피 보기`, `레시피 접기`, `다른 안주 추천받기`, `재료`, `만드는 방법`, `영상 보기`, `YouTube에서 보기` | `components/cocktail/FoodPairingSection.jsx:99` |
| 즐겨찾기 비회원 | `로그인이 필요합니다`, `즐겨찾기 목록을 확인하려면 로그인이 필요합니다`, `로그인` | `pages/Favorites.jsx:26` |
| 즐겨찾기 헤더 | `즐겨찾기 목록`, `{n}개의 칵테일이 목록에 있습니다`, `아직 목록에 칵테일이 없습니다` | `pages/Favorites.jsx:41` |
| 즐겨찾기 빈·오류 | `즐겨찾기가 비어 있습니다`, `칵테일의 하트를 눌러 즐겨찾기에 추가하세요!`, `칵테일 둘러보기`, `즐겨찾기한 칵테일을 불러오는 중 오류가 발생했습니다` | `pages/Favorites.jsx:51` |
| 추천 공통 | `칵테일 추천받기`, `두 가지 방법으로 완벽한 칵테일을 찾아보세요`, `AI 분석`, `재료별`, aria `추천 방법 선택`, 모달 `칵테일 상세정보` | `pages/Recommend.jsx:19`; `components/recommend/RecommendTabs.jsx:7` |
| 사진 입력 | `이미지 업로드`, `사진을 업로드하면 AI가 분위기를 분석하여 어울리는 칵테일을 추천해드립니다`, `이미지를 여기에 드롭하거나 클릭하여 업로드`, `jpg, png 지원`, alt `업로드된 이미지 미리보기`, aria `이미지 삭제`, `이미지 분석` | `components/recommend/AiTab.jsx:114` |
| 사진 미리보기 라벨 | `분석 중...`, `레시피 미리보기`, `추천 결과 미리보기` | `components/recommend/AiTab.jsx:103` |
| 사진 결과 | `분위기 분석`, `{description}`, `{mood 태그}`, `추천 유형:`, `{cocktailType}`, `추천 칵테일` | `components/recommend/AiTab.jsx:163` |
| 사진 실패·0개 | 전용 문구 없음(console/숨겨진 결과 영역) | `components/recommend/AiTab.jsx:83` |
| 재료 입력 | `어떤 재료를 가지고 계신가요?`, `보유한 재료를 선택하면 만들 수 있는 칵테일을 찾아드립니다.`, `로그인하면 재료 선택을 저장할 수 있습니다.`, placeholder `재료 검색...`, aria `재료 검색` | `components/recommend/IngredientsTab.jsx:113` |
| 재료 요약·결과 | `{n}개 재료 선택됨`, `전체 해제`, `칵테일 찾기`, `검색 중...`, `레시피 미리보기`, `추천 결과 미리보기`, `만들 수 있는 칵테일 ({n}개)` | `components/recommend/IngredientsTab.jsx:102`; `components/recommend/IngredientsTab.jsx:160` |
| 재료 실패·0개 | 전용 문구 없음 | `components/recommend/IngredientsTab.jsx:178` |
| 로그인 | `다시 오신 것을 환영합니다`, `Koktelo 계정에 로그인하세요`, `이메일`, `이메일을 입력하세요`, `비밀번호`, `비밀번호를 입력하세요`, `로그인`, `계정이 없으신가요?`, `회원가입` | `pages/Login.jsx:67` |
| 로그인 검증 | `이메일을 입력해주세요`, `유효하지 않은 이메일 형식입니다`, `비밀번호를 입력해주세요`, 오류 배너는 실제로 `serverError` | `pages/Login.jsx:20`; `pages/Login.jsx:75` |
| 가입 | `계정 만들기`, `Koktelo에 가입하고 다양한 칵테일을 만나보세요`, `이름`, `이름을 입력하세요`, `이메일`, `이메일을 입력하세요`, `비밀번호`, `비밀번호를 입력하세요`, `비밀번호 확인`, `비밀번호를 다시 입력하세요`, `이미 계정이 있으신가요?`, `로그인` | `pages/Signup.jsx:82` |
| 가입 검증 | `이름을 입력해주세요`, `이름은 최소 2자 이상이어야 합니다`, `이메일을 입력해주세요`, `유효하지 않은 이메일 형식입니다`, `비밀번호를 입력해주세요`, `비밀번호는 최소 6자 이상이어야 합니다`, `비밀번호를 다시 입력해주세요`, `비밀번호가 일치하지 않습니다` | `pages/Signup.jsx:22` |
| 저장소 인증 결과 | `Email already exists`(가입에서 표시), `User not found`, `Invalid password`(로그인 버그 때문에 실제 배너 대신 숨음) | `utils/storage.js:25`; `utils/storage.js:46` |
| 공통 닫기·버튼 | aria `Close modal`, 로딩 버튼은 텍스트 없이 스피너 | `components/common/Modal.jsx:58`; `components/common/Button.jsx:31` |

**상세에서 쓰는 한글 사전 전체** (`constants/cocktailMappings.js:3`):

- 카테고리: Ordinary Drink→일반 칵테일, Cocktail→칵테일, Milk / Float / Shake→밀크 / 플로트 / 쉐이크, Other/Unknown→기타, Cocoa→코코아, Shot→샷, Coffee / Tea→커피 / 차, Homemade Liqueur→수제 리큐어, Punch / Party Drink→펀치 / 파티 음료, Beer→맥주, Soft Drink→소프트 드링크.
- 잔: Highball glass→하이볼 잔, Cocktail glass→칵테일 잔, Old-fashioned glass→올드 패션드 잔, Whiskey Glass→위스키 잔, Collins glass→콜린스 잔, Shot glass→샷 잔, Champagne flute→샴페인 플루트, Margarita glass→마르가리타 잔, Wine Glass→와인 잔, Beer Glass→맥주 잔, Pint glass→파인트 잔, Copper Mug→구리 머그, Hurricane glass→허리케인 잔, Punch bowl→펀치 볼, Pitcher→피처, Martini Glass→마티니 잔, Mason jar→메이슨 자, Irish coffee cup→아이리시 커피 컵, Coffee mug→커피 머그.
- 알코올: Alcoholic→알코올, Non alcoholic→무알코올, Optional alcohol→알코올 선택. 사전에 없는 값은 원문 표시다.

**화면에 노출될 수 있는 데모 데이터 문구** (`api/gemini.js:208`, `api/gemini.js:245`):

| 분위기 태그 | 설명 | 유형 · 추천 재료 |
|---|---|---|
| romantic, warm, intimate | A cozy and romantic atmosphere perfect for an evening drink | sweet · Champagne, Strawberry, Vodka |
| energetic, vibrant, fun | A lively and exciting atmosphere full of energy | tropical · Rum, Pineapple, Coconut |
| calm, relaxed, peaceful | A serene and tranquil setting for unwinding | refreshing · Gin, Tonic, Lime |
| sophisticated, elegant, classic | An upscale and refined atmosphere | strong · Whiskey, Vermouth, Bitters |
| adventurous, exotic, mysterious | An intriguing atmosphere that sparks curiosity | exotic · Tequila, Mezcal, Agave |

| 음식 표시명 | 추천 이유 |
|---|---|
| 브루스케타 (Bruschetta) | 가볍고 상큼한 토마토와 바질의 조합이 칵테일의 풍미를 더욱 살려줍니다. |
| 새우 요리 (Shrimp) | 해산물의 담백한 맛이 칵테일의 깔끔한 맛과 잘 어울립니다. |
| 타코 (Tacos) | 매콤하고 풍부한 맛의 타코가 칵테일의 상쾌함과 완벽한 균형을 이룹니다. |
| 연어 구이 (Salmon) | 연어의 부드럽고 풍부한 맛이 칵테일과 훌륭하게 조화됩니다. |
| 치즈 플래터 (Cheese) | 다양한 치즈의 풍부한 맛이 칵테일의 복잡한 향과 맛을 보완해줍니다. |
| 치킨 요리 (Chicken) | 바삭하고 풍미 있는 치킨이 칵테일의 청량감과 잘 어울립니다. |

CSS에만 있는 `.ai-notice`·`.test-account` 등은 실제 안내가 렌더된 증거가 아니다. API 키 미설정 안내는 JSX에서 출력되지 않는다.

## 4. v1 결함 · 이상 동작과 v2 검토 권고

정적 코드로 확인한 결함과 실행 시 확인이 필요한 위험을 구분했다. P1/P2는 이식 우선순위 제안이며, v1 운영 사고 등급을 주장하지 않는다. 이 문서는 legacy 수정 권한을 만들지 않는다.

| ID | 종류·우선 | 관찰 · 발생 조건 | 근거 | v2 검토 권고 |
|---|---|---|---|---|
| B001 | 확정 P1 | 로그인 실패 배너가 변수 값 대신 리터럴 `serverError` 표시 | `pages/Login.jsx:75` | 실제 ProblemDetail 메시지·필드 오류 출력 |
| B002 | 확정 P2 | 오늘 추천 전/실패 상태도 스켈레톤, 사용자에게 로딩으로 보임 | `pages/Home.jsx:117` | 유휴·로딩·실패 분리, 초기 픽/재시도 명세 |
| B003 | 확정 P1 | U·X 누락으로 해당 글자 데이터가 전체 수집에서도 빠짐 | `hooks/useEncyclopediaData.js:55`; `pages/Encyclopedia.jsx:14` | 완전한 목록·한국어/알파벳 점프 |
| B004 | 확정 P2 | 검색어 앞뒤 공백을 실제 includes에 적용 | `hooks/useEncyclopediaData.js:76` | 정규화된 단일 검색어 사용 |
| B005 | 위험 P1 | A→B 상세/닫기 뒤 늦은 응답이 재개방·다른 내용 표시 가능 | `pages/Encyclopedia.jsx:43`; `hooks/useEncyclopediaData.js:98` | query key·취소·현재 ID 확인, 독립 URL |
| B006 | 확정 P1 | 카드가 키보드 포커스는 되나 Enter/Space로 열리지 않음, 미찜 하트 hover 의존 | `components/cocktail/CocktailCard.jsx:19`; `components/cocktail/CocktailCard.css:35` | 링크/버튼 의미, focus-within·터치 노출 |
| B007 | 확정 P1 | 모달 포커스 관리·dialog 의미·배경 차단 없음 | `components/common/Modal.jsx:50` | 접근성 DS 또는 상세 URL, Escape/복귀 포함 |
| B008 | 확정 P2 | 번역 실패/키없음도 원문을 성공으로 저장, 다시 번역 불가 | `api/gemini.js:150`; `components/cocktail/CocktailInstructions.jsx:24` | 상태 반환·실패 재시도·원문 토글 |
| B009 | 위험 P1 | 같은 상세 컴포넌트에 다른 칵테일 prop 전달 시 번역·안주 결과 남음 | `components/cocktail/CocktailInstructions.jsx:15`; `components/cocktail/FoodPairingSection.jsx:18` | slug별 상태·query key, 오래된 응답 차단 |
| B010 | 확정 P2 | 추천 탭 전환으로 파일·결과·게스트 재료 선택 소실 | `pages/Recommend.jsx:28` | 상태 수명·재진입 정책 명시 |
| B011 | 확정 P1 | 결과 미리보기 변경이 mouseenter 전용 | `components/recommend/AiTab.jsx:188`; `components/recommend/IngredientsTab.jsx:185` | 키보드/터치 선택 경로, 작은 화면은 상세 이동 |
| B012 | 확정 P1 | 파일 크기/형식 검증·읽기 실패 처리 없음, PNG도 AI 요청은 JPEG로 표기 | `components/recommend/AiTab.jsx:24`; `api/gemini.js:34` | 허용형식·용량·정확 MIME·오류 안내 |
| B013 | 위험 P1 | 이미지 삭제/교체 후 이전 분석 응답이 결과를 다시 채움 | `components/recommend/AiTab.jsx:52` | AbortSignal·요청 ID·unmount 정리 |
| B014 | 확정 P1 | 사진/재료 추천0개·실패 안내가 없고 재실행 동선 불명확 | `components/recommend/AiTab.jsx:181`; `components/recommend/IngredientsTab.jsx:178` | 3상태와 수정/재시도 CTA |
| B015 | 확정 P2 | 저장 재료 []·로그아웃을 local 선택에 반영하지 않음; state updater 안 외부 저장 부작용 | `components/recommend/IngredientsTab.jsx:32`; `components/recommend/IngredientsTab.jsx:47` | 계정 전환·초기화 동기화, 순수 updater |
| B016 | 확정 P1 | 한 재료만 맞아도 “만들 수 있는 칵테일”로 안내 | `components/recommend/IngredientsTab.jsx:67`; `components/recommend/IngredientsTab.jsx:180` | 전체 필요 재료·부족수 계산, v2 두 그룹 |
| B017 | 확정 P1 | 평문 비밀번호·위변조 가능한 사용자 객체 저장, 파싱/쓰기 예외 복구 없음 | `utils/storage.js:7`; `utils/storage.js:28` | 목 인증임을 분명히, 실제 인증은 2단계, 저장소 손상 복구 |
| B018 | 확정 P1 | 외부 실패를 []/null/데모로 치환해 실제 결과·통신 오류·무작위 폴백 구분 불가 | `api/cocktail.js:49`; `api/meal.js:46`; `api/gemini.js:56` | 명시적 오류·데모 출처·DTO 검증 |
| B019 | 정적 위험 P1 | 홈480px·추천600px·이미지400px·안주3열, 모바일 CSS 분기 전무 | `pages/Home.css:1`; `components/recommend/AiTab.css:24` | 320·360·768 및 확대200% 실제 측정 |
| B020 | 확정 P2 | 애니메이션/스켈레톤 모션 감소 처리 없음 | `index.css:1`; `components/cocktail/CocktailGrid.css:1` | prefers-reduced-motion·정적 로딩 폴백 |
| B021 | 확정 P1 | 공통 입력 label과 input 미연결, 오류 설명·invalid 의미 없음 | `components/common/Input.jsx:22` | id/htmlFor·aria-describedby/invalid |
| B022 | 확정 P1 | loading 버튼 children 제거로 접근 가능한 이름 사라짐 | `components/common/Button.jsx:31` | 이름 유지·aria-busy·진행 상태 안내 |
| B023 | 확정 P2 | 상세의 strInstructionsKO를 소비하지만 v1 내부에서 생성/저장하는 경로 없음; preview 번역 함수는 미사용 | `components/cocktail/CocktailDetail.jsx:82`; `components/cocktail/CocktailDetailPreview.jsx:29` | v2 한국어 목 데이터, 단일 상세 콘텐츠 모델 |
| B024 | 확정 P2 | API 캐시 JSON.parse가 try 밖, fetch reject 때 timeout 정리 지연, 무기한 세션 캐시 | `api/cocktail.js:9`; `api/meal.js:9` | 안전한 캐시 파싱·finally cleanup·취소 정책 |

## 5. 대응 없음 · 설계 확인이 필요한 항목

“대응 없음”은 기능 추가 요청과 다르다. 미사용 코드·v1 임의 제한은 제거가 합리적일 수 있으며, v2 신규 요구는 기능 범위와 계약을 따른다.

| ID | 대응 없음인 v1 동작/규칙 | 관련 항목 | Claude에게 넘길 질문·제안 |
|---|---|---|---|
| G001 | `/encyclopedia`·`/favorites` 옛 URL 전환 | P001 | 각각 `/cocktails`·`/me/favorites`로 리다이렉트할지? |
| G002 | 푸터의 구성·팀 링크 | P006 | 제품에 필요한 출처/소개만 둘지, 기존 팀 영역은 제외할지? |
| G003 | Cocoa 제외 규칙 | E003 | 제품 요구 근거 없음. v2 목 데이터 선정 정책과 별도로 결정 |
| G004 | 검색·필터·정렬·페이지·스크롤·preview 보존 | E012, R005 | URL query·뒤로가기·계정 전환별 상태 수명 명세 필요 |
| G005 | 추천 탭·이미지·결과·게스트 선택의 수명 | R002, A003 | 탭 전환은 보존, 삭제·로그아웃은 목적에 맞게 초기화하는 안 제안 |
| G006 | 모달의 접근성/복귀 정책 | C005, C006 | 독립 URL 기본, 목록 preview는 expanded 이상. 보조 모달이 남으면 DS 명세 필요 |
| G007 | 재료 선택 즉시 내 바 저장 | I004 | 추천용 일시 선택과 실제 내 바 편집을 같은 것으로 취급할지? |
| G008 | 인증 후 원래 목적지 복귀 | U002, F001 | v1에도 없음. `/me/*` 로그인 후 returnTo 계약 제안 |
| G009 | 임의 표시 제한(더보기+16, 재료50, 추천12) | C004, I003, I008 | v2 페이지24·추천 계약에 맞추고 v1 숫자는 맹목 이식 안 함 |
| G010 | 미사용 유틸·호환 함수·도달 불가 번역 UI | N012, C010 | 제품 기능으로 이식하지 않고 필요한 것만 구현 |

**FEATURES 내부 우선순위 주의(Claude 소유, 수정하지 않음):**

- §1 표에는 재료 상세·전문가 목록·프로필·알림 경로가 남아 있으나 §0.2에서 제외한다. §2~5의 다중 이미지·대댓글·북마크·승격2단계·번역 수정·변형·페어링 투표도 §0.2를 우선한다. §8 마지막 후순위 API 목록 및 타입 계약과 함께 확인한다.
- §7의 “리퀴드 글래스 카드”, §5의 글래스/배지 표현은 뒤에 합의한 D-001·D-004·D-005와 새 D-007의 재질 범위를 대입해야 한다. 홈 사진 전체/모든 콘텐츠를 유리나 연한 상자로 만드는 요구로 읽지 않는다.
- `지금 만들 수 있음`/`1개만 더 있으면`은 v1의 겹침 순위와 다르다. 단위·장식·상시 보유 기본재료를 어떻게 세는지는 v2 계약과 D-003에서 확정해야 한다.

## 6. v2 화면 명세에 넘기는 상태·인터랙션 점검표

| 흐름 | 기본/성공 | 로딩 | 빈 상태 | 오류·취소 | 입력·복귀·폭 |
|---|---|---|---|---|---|
| 홈 | 오늘 픽·인기 출처 정확 | 영역별 스켈레톤 | 인기0개 대안 | 오늘/인기 독립 재시도 | 주 CTA 한 개 강조, 320px·큰 글자 |
| 도감 | 검색·필터 교집합·페이지 | 메타/목록 구분 | 조건 요약·지우기 | 실패와0개 구분 | 키보드 카드·URL query·뒤로가기 |
| 상세 | slug와 콘텐츠 일치 | 상세 영역 스켈레톤 | 재료/조리법 누락 설명 | 404·재시도·오래된 응답 차단 | 원문 토글·계량·focus 복귀 |
| 사진 추천 | 사진→분석→8후보·근거 | 업로드/분석/매칭 | 수정·재시도 | 형식/크기·실패·취소 | 삭제/교체 경합·필수 Soft Motion 구역 |
| 재료 추천 | 전체 가능/1개 부족 분리 | 사전/추천 구분 | 선택 변경 CTA | 사전/매칭 재시도 | 50개 이후 접근·계정 전환·터치 선택 |
| 즐겨찾기 | 회원별 결과 | auth/목록 구분 | 도감 CTA | 일부실패·모두실패·재시도 | 마지막 해제·새로고침·로그인 복귀 |
| 인증 | 목 계정·권한 일관성 | 버튼 이름 유지 | 필수값 안내 | 필드·폼 오류·저장소 손상 | label 연결·Enter·returnTo |
| 안주 | 이유·요리 매칭·하나 확장 | 단계/상태 안내 | 음식 미매칭/0개 | 다시 추천·상세 변경 중단 | 긴 제목·이미지 대체·영상 링크 |

각 흐름은 라이트/다크×liquid/standard/lite, 모션 감소, 키보드, 320/360/768px에서 확인할 대상이다. 이 문서 작성만으로 v2 해당 조합을 검증했다고 보지 않는다. 한 화면에 모든 필터·모드·대안을 펼치지 않고, 보조 선택은 문맥과 단계에 맞춰 보여주는 D-005 원칙을 따른다.

## 7. 조사 파일 목록 · 검증

56개 모두 읽었다. 아래 줄 수는 조사 시점 원본이며, 소스 위치 검증 스크립트로 이 문서의 `파일:줄`이 실제 파일 범위 안인지 확인한다. 의미·실행 결과를 자동 검증하는 테스트는 아니다.

| 파일 (`legacy/koktelo-v1/src/` 기준) | 줄 수 | 조사 |
|---|---:|---|
| `api/cocktail.js` | 136 | 읽음 |
| `api/gemini.js` | 292 | 읽음 |
| `api/meal.js` | 113 | 읽음 |
| `App.jsx` | 25 | 읽음 |
| `components/cocktail/CocktailCard.css` | 113 | 읽음 |
| `components/cocktail/CocktailCard.jsx` | 60 | 읽음 |
| `components/cocktail/CocktailDetail.css` | 376 | 읽음 |
| `components/cocktail/CocktailDetail.jsx` | 97 | 읽음 |
| `components/cocktail/CocktailDetailPreview.css` | 164 | 읽음 |
| `components/cocktail/CocktailDetailPreview.jsx` | 133 | 읽음 |
| `components/cocktail/CocktailDetailSkeleton.css` | 151 | 읽음 |
| `components/cocktail/CocktailDetailSkeleton.jsx` | 54 | 읽음 |
| `components/cocktail/CocktailGrid.css` | 81 | 읽음 |
| `components/cocktail/CocktailGrid.jsx` | 67 | 읽음 |
| `components/cocktail/CocktailIngredients.jsx` | 40 | 읽음 |
| `components/cocktail/CocktailInstructions.jsx` | 51 | 읽음 |
| `components/cocktail/FoodPairingSection.css` | 6 | 읽음 |
| `components/cocktail/FoodPairingSection.jsx` | 177 | 읽음 |
| `components/common/Button.css` | 97 | 읽음 |
| `components/common/Button.jsx` | 44 | 읽음 |
| `components/common/Footer.css` | 111 | 읽음 |
| `components/common/Footer.jsx` | 47 | 읽음 |
| `components/common/Header.css` | 138 | 읽음 |
| `components/common/Header.jsx` | 72 | 읽음 |
| `components/common/Input.css` | 72 | 읽음 |
| `components/common/Input.jsx` | 32 | 읽음 |
| `components/common/Layout.css` | 10 | 읽음 |
| `components/common/Layout.jsx` | 18 | 읽음 |
| `components/common/Modal.css` | 95 | 읽음 |
| `components/common/Modal.jsx` | 70 | 읽음 |
| `components/recommend/AiTab.css` | 71 | 읽음 |
| `components/recommend/AiTab.jsx` | 203 | 읽음 |
| `components/recommend/IngredientsTab.jsx` | 202 | 읽음 |
| `components/recommend/RecommendTabs.jsx` | 36 | 읽음 |
| `constants/cocktailMappings.js` | 43 | 읽음 |
| `context/AuthContext.jsx` | 103 | 읽음 |
| `context/useAuth.js` | 11 | 읽음 |
| `hooks/useCocktailModal.js` | 21 | 읽음 |
| `hooks/useEncyclopediaData.js` | 138 | 읽음 |
| `hooks/useFavoritesData.js` | 36 | 읽음 |
| `hooks/useHomeData.js` | 42 | 읽음 |
| `index.css` | 225 | 읽음 |
| `main.jsx` | 16 | 읽음 |
| `pages/Auth.css` | 138 | 읽음 |
| `pages/Encyclopedia.css` | 141 | 읽음 |
| `pages/Encyclopedia.jsx` | 200 | 읽음 |
| `pages/Favorites.css` | 71 | 읽음 |
| `pages/Favorites.jsx` | 86 | 읽음 |
| `pages/Home.css` | 289 | 읽음 |
| `pages/Home.jsx` | 195 | 읽음 |
| `pages/Login.jsx` | 122 | 읽음 |
| `pages/Recommend.css` | 389 | 읽음 |
| `pages/Recommend.jsx` | 45 | 읽음 |
| `pages/Signup.jsx` | 158 | 읽음 |
| `utils/helpers.js` | 76 | 읽음 |
| `utils/storage.js` | 124 | 읽음 |

검증 결과: 파일 목록 56/56 일치(JS/JSX 37·CSS 19), 동작 ID 101개 중복 0, 결함/위험 24개, 대응 없음 10개, 소스 위치 206개 모두 실제 파일의 줄 범위 안에 있다. 고정 한국어 문구 126개를 원문과 대조했으며, JSX 줄바꿈·강조로 나뉜 홈 제목 1개는 수동 대조했다. 이 수치는 정적 감사 범위이며 런타임 재현·외부 서비스 응답 품질을 보증하지 않는다.
