# 디자인 시스템

> 소유: Claude (`tokens/` · `theme/` · `quality/` · `glass/`) / GPT (`components/` 및 화면)
> **상태: 잠정안.** 이 문서의 값은 Claude가 혼자 정한 것이라 ADR-017에 따라 [D-001 토론](collab/debates/D-001-design-foundation.md) 결론 전까지 잠정안이다. 각 절의 `[D-001 #n]`이 해당 쟁점이다. 결론이 나면 표시를 `[합의 D-001 #n]`으로 바꾼다.
> 글래스 재질 · 가장자리 굴절: [D-004 토론](collab/debates/D-004-regional-glass-materials.md) 잠정 구현(사용자 요구 2026-11-17). FPS 자동 강등은 후순위(FEATURES §0).
> 레퍼런스: Material Design 3 (https://m3.material.io/develop) + Apple Liquid Glass를 **포인트로만** 사용

## 0. 원칙

1. **토큰 외 값 금지**: 색 · 글꼴 크기 · 모서리 · 그림자 · 모션 시간은 반드시 `--md-sys-*` 또는 `--kt-*` 변수로 쓴다. 컴포넌트 CSS에 `#hex`, `rgb()`, 임의 그림자 값을 직접 쓰지 않는다 (린트로 검사 예정).
2. **M3 구조, 자체 구현**: Material Web(`@material/web`) 웹 컴포넌트는 쓰지 않고, M3 사양(색 역할 · 상태 레이어 · 타이포 · 모양 · 모션)을 따르는 **React 컴포넌트를 직접 만든다** (ADR-005).
3. **리퀴드 글래스는 양념**: 떠 있는 내비게이션 · 컨트롤 계층에만, **구역마다 다른 재질**로 쓴다(§9). 본문 · 목록 · 폼 · 읽는 정보에는 쓰지 않는다.
4. **품질 모드가 모든 효과를 지배**: 블러 · 굴절 · 애니메이션은 `data-quality`에 따라 단계적으로 꺼진다.
5. 접근성: WCAG 2.2 AA (본문 대비 4.5:1, 큰 글자 · 아이콘 3:1), 키보드 조작, 포커스 링 필수.

## 1. 테마 (화이트 / 다크) — 색 스킴 [D-001 #1]

- `<html data-theme="light|dark">`. 사용자 설정이 `system`이면 `prefers-color-scheme`를 따른다.
- 화면 깜빡임 방지: `index.html`의 인라인 스크립트가 React 로드 전에 `data-theme`, `data-quality`를 설정한다.
- **시드 색**: v1 브랜드 오렌지 `#FF791B` (`legacy/koktelo-v1/src/index.css:12`). 스킴 잠정안: **Fidelity** (비교 후보 Tonal Spot · Vibrant는 `<html data-scheme>`로 전환).
- 팔레트는 `@material/material-color-utilities`로 시드에서 생성하는 스크립트(`npm run tokens`)가 `design-system/tokens/color.css`를 만든다. **생성 파일은 직접 수정 금지**.

### 색 역할 (M3)
`primary`, `on-primary`, `primary-container`, `on-primary-container`, `secondary…`, `tertiary…`, `error…`,
`surface`, `on-surface`, `on-surface-variant`, `surface-dim`, `surface-bright`,
`surface-container-lowest | low | (기본) | high | highest`,
`outline`, `outline-variant`, `inverse-surface`, `inverse-on-surface`, `inverse-primary`, `scrim`, `shadow`.

변수명: `--md-sys-color-<role>` (예: `--md-sys-color-surface-container-high`).

### 프로젝트 확장 색 (`--kt-*`) [D-001 #2 · #3]
| 토큰 | 용도 |
|---|---|
| `--kt-color-expert` / `--kt-color-on-expert` | 전문가 배지 · 전문가 평점 (tertiary 계열에서 파생) |
| `--kt-color-community` | 커뮤니티 레시피 배지 |
| `--kt-color-official` | 공식 레시피 배지 |
| `--kt-color-rating` | 별점 |
| `--kt-flavor-<sweet\|sour\|bitter\|strength\|fizz…>` | 맛 프로필 차트 (색각 이상 대비 검증 필수) |

## 2. 타이포그래피 [D-001 #4 · #5]

- 글꼴: **Pretendard Variable** (한글 · 라틴 통합, OFL). v1의 Inter를 대체한다. 숫자 정렬이 필요한 곳은 `font-variant-numeric: tabular-nums`.
- M3 타입 스케일 (크기/행간/굵기, px):

| 역할 | Large | Medium | Small |
|---|---|---|---|
| display | 57/64/400 | 45/52/400 | 36/44/400 |
| headline | 32/40/400 | 28/36/400 | 24/32/400 |
| title | 22/28/400 | 16/24/500 | 14/20/500 |
| body | 16/24/400 | 14/20/400 | 12/16/400 |
| label | 14/20/500 | 12/16/500 | 11/16/500 |

- **줄바꿈 (D-001 #5 확정)**: 값은 위 M3 원값 그대로. 전역 `word-break: keep-all`(어절 단위) + `overflow-wrap: break-word`(긴 무공백 문자열만 넘칠 때 끊음). 굵기 600 · 행간 +2px 보정은 측정 결과 철회 — 위계는 크기 · 여백 · 사진 배치로 만든다. 사진 옆 제목이 묻힌다는 근거가 D-003에서 나오면 그 역할만 500으로 재검토.
- **display-large 제한**: 360px에서 한 줄 6자가 한계 [D-001 E19] → 칵테일 이름 · 사용자 제목 같은 **가변 길이 글에 display-large 금지**. 고정 문구("오늘의 칵테일")에만.
- 변수: `--md-sys-typescale-<role>-<size>-{font|size|line-height|weight|tracking}`. 유틸 클래스 `.kt-type-body-large` 제공.

## 3. 모양 (Shape) [D-001 #6]

| 토큰 | 값 | 주 용도 |
|---|---|---|
| `--md-sys-shape-corner-none` | 0 | |
| `…-extra-small` | 4px | 툴팁, 작은 칩 |
| `…-small` | 8px | 칩, 텍스트 필드 |
| `…-medium` | 12px | 카드 |
| `…-large` | 16px | 큰 카드, 내비게이션 드로어 |
| `…-extra-large` | 28px | 다이얼로그, 바텀 시트, 히어로 카드 |
| `…-full` | 9999px | 버튼, FAB, 캡슐 내비게이션 |

- **카드 반경 (D-001 #6 확정)**: 폭 전체 사진 카드(히어로 · 오늘의 칵테일 · 추천 결과) = `large`, 목록 · 그리드 카드 = `medium`. 안쪽 요소 반경 = 바깥 반경 − 안쪽 여백(동심).

## 4. 고도 (Elevation)

M3는 그림자보다 **표면 색조(surface-container 단계)** 로 높이를 표현한다. 그림자 토큰은 level 0~5만 사용.
- 카드 기본: `surface-container-low` + level 0~1
- 떠 있는 바 · FAB: level 3, 다이얼로그 · 시트: level 3~4

## 5. 모션

| 토큰 | 값 |
|---|---|
| `--md-sys-motion-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `--md-sys-motion-easing-standard-decelerate` | `cubic-bezier(0, 0, 0, 1)` |
| `--md-sys-motion-easing-standard-accelerate` | `cubic-bezier(0.3, 0, 1, 1)` |
| `--md-sys-motion-easing-emphasized-decelerate` | `cubic-bezier(0.05, 0.7, 0.1, 1)` |
| `--md-sys-motion-easing-emphasized-accelerate` | `cubic-bezier(0.3, 0, 0.8, 0.15)` |
| duration short1~4 | 50 / 100 / 150 / 200 ms |
| duration medium1~4 | 250 / 300 / 350 / 400 ms |
| duration long1~4 | 450 / 500 / 550 / 600 ms |

### 5.1 스프링 [D-006 잠정]
M3 Expressive · Standard 스프링(androidx 토큰 값, stiffness / 감쇠비). 원본 `design-system/motion/spring.ts`, CSS는 `npm run tokens`가 `tokens/spring.css`에 `linear()` 이징으로 만든다 — 직접 수정 금지. 짝: `--kt-motion-spring-<이름>` + `--kt-motion-spring-<이름>-duration`.

| 이름 | stiffness / 감쇠비 | 오버슈트 · 정착 | 쓰는 곳 |
|---|---|---|---|
| `expressive-fast-spatial` | 800 / 0.6 | 9.5% · 417ms | 누름에서 놓을 때 튕김 · 굴절 부풀기 복귀 |
| `expressive-default-spatial` | 380 / 0.8 | 1.5% · 483ms | 선택 렌즈 이동(내비 · 스위치 손잡이) |
| `expressive-slow-spatial` | 200 / 0.8 | — · 650ms | 큰 면 이동(예약) |
| `standard-{fast,default,slow}-spatial` | 1400 · 700 · 300 / 0.9 | < 0.3% | 누를 때(fast) · 튕기면 안 되는 이동 |
| `{fast,default,slow}-effects` | 3800 · 1600 · 800 / 1.0 | 0 | 색 · 불투명도 · 굴절 강도 |

- 모션은 **이벤트 때만**(누름 · 선택 · 전환) 돈다. 쉬는 동안 JS · 페인트 0. 무한 반복 · 상시 포인터 추적 금지(반사광은 포인터 입력 때만).
- 품질: liquid = 스프링 + 늘어남 + 굴절 변화 / standard = 표준 이징 미끄러짐 / lite · `prefers-reduced-motion` = 즉시.
- `linear()` 이징은 처음 속도 0인 0→1 전환용. 이동 중 방향이 바뀌는 요소는 JS가 같은 스프링으로 키프레임을 만들어 속도를 이어받는다(`glass/lensMotion.ts`).

## 6. 상태 레이어 (State layer)

모든 인터랙티브 요소는 `::before` 상태 레이어(콘텐츠 색 기준 불투명도)를 가진다.
hover 8% · focus 10% · pressed 10% · dragged 16% · 비활성 콘텐츠 38% / 컨테이너 12%.

## 7. 레이아웃 (M3 창 크기 클래스)

| 클래스 | 폭 | 내비게이션 |
|---|---|---|
| compact | < 600 | 하단 **내비게이션 바** (리퀴드 캡슐) |
| medium | 600–839 | 내비게이션 레일 |
| expanded | 840–1199 | 내비게이션 레일 + 2단 레이아웃(목록 · 상세) |
| large / extra-large | ≥ 1200 | 레일(확장형) 또는 드로어, 콘텐츠 최대폭 1200px |

주요 목적지(5개 이하): 홈 · 도감 · 추천 · 커뮤니티 · 내 정보.

## 8. 품질 모드 (리퀴드 / 보통 / 저성능) — 자동 감지 [D-001 #8]

`<html data-quality="liquid|standard|lite">`. 사용자 설정이 `auto`이면 다음 순서로 결정한다 (D-001 #8 결론 제안 B′ — 코어 · 메모리는 GPU 합성 비용을 보여 주지 못한다).

1. `prefers-reduced-transparency: reduce` → `lite`
2. `navigator.deviceMemory ≤ 4` 또는 `hardwareConcurrency ≤ 4` → `lite`
3. 그 외 → `standard`. **`liquid`는 사용자가 직접 켠다** (선택은 `kt.quality`에 저장)
- `prefers-reduced-motion: reduce`는 품질과 별개로 모션만 줄인다 (눌림 · 전환 제거).
- FPS 자동 강등은 넣지 않는다 (FEATURES §0 후순위).

| 항목 | liquid | standard | lite |
|---|---|---|---|
| 글래스 표면 | 블러 + 채도 + 재질별 베벨 · 그림자 + **가장자리 굴절**(Chromium 데스크톱, `dock` · `control`만) | 블러 + 채도 + 틴트 +10%p (베벨 · 굴절 없음) | 재질의 **틴트를 불투명하게** + 1px `outline-variant` |
| 포인터 반사광 | O (rAF 1회/프레임) | X | X |
| 페이지 전환 | View Transitions + 강조 이징 | 페이드 | 즉시 |
| 스켈레톤 | 쉬머 애니메이션 | 쉬머 | 정적 회색 |
| 그림자 | level 토큰 | level 토큰 | level 0~1만 |
| 이미지 | 고해상도 | 고해상도 | 작은 썸네일 우선, 지연 로딩 |

- 설정 위치: 내 정보 > 설정 (세그먼트 버튼: 자동 / 리퀴드 / 보통 / 저성능). 로그인 사용자는 서버(`users.quality_pref`)에 저장.
- 테마와 품질은 독립적이다 (라이트 × 저성능 가능).

## 9. 리퀴드 글래스 규칙 [D-001 #7 · D-004]

> 범위(#7)는 결론 제안 상태, 재질 · 굴절(D-004)은 토론 중 잠정 구현이다. 값은 `/dev/style` "리퀴드 글래스" 장면에서 비교한다.

### 9.1 구역별 재질 (이 표 외 사용 금지 — 추가 · 삭제는 디자인 토론으로)

| `variant` | 재질 (D-004 어휘) | 위치 | 틴트 · 블러 | 굴절 | 글자 대비 기준 |
|---|---|---|---|---|---|
| — | Solid | 콘텐츠 전부 · 사진 위 **글자** 칩(별점 · 출처) · 홈 히어로 카드 | 불투명 M3 표면 | 없음 | 4.5:1 |
| `bar` | Frosted | 상단 앱 바 — 스크롤 전 Solid, 콘텐츠 위로 뜰 때만 글래스 | 탐색 틴트 57%(라이트) · 73%(다크) · 24px | 없음 | 4.5:1 |
| `dock` | Frosted + 안쪽 선택 렌즈 | compact 하단 내비 캡슐(`GlassNav`). 선택 표시는 항목을 따라 움직이는 렌즈 [D-006 잠정] | 탐색 틴트 · 24px · 베벨 · 뜬 그림자 | 바깥 없음 · 렌즈만 | 4.5:1 |
| (렌즈) | Clear lens | `GlassLens` — 내비 선택 렌즈 · 테마 스위치 손잡이만 (같은 부품 안의 통제된 예외, D-004 M-4) | 틴트 0 · 블러 0 · 베벨. standard · lite는 선택 컨테이너 색 알약(내용 아래) | 정착 14 · 이동 중 최대 24, 정착 상태 글자 왜곡 0 | 아래 글자 그대로 |
| `control` | Clear edge | 사진 위 **아이콘 전용** 버튼 (뒤로 · 즐겨찾기 · 공유) | 고정 밝은 틴트 46% · 6px · 베벨 (테마 무관) | 강함 · 누르면 눌림 | 3:1 (아이콘) |
| `sheet` | Dense | 짧은 액션 시트 · 메뉴형 다이얼로그 (긴 폼은 Solid) | 80% · 32px | 없음 | 4.5:1 |
| `action` | 브랜드 Solid + 베벨 | FAB · 확장 FAB | primary-container 84~100% · 두꺼운 베벨 | 없음 (틴트가 진해 안 보임) | 4.5:1 |
| `hero` | — | D-001 #7 비교 전용, 화면 사용 금지 | | | |

**금지**: 목록 카드, 게시글 본문, 폼 입력 필드, 표, 긴 텍스트, 데이터 시각화, **글래스 위 글래스**(독립 표면끼리 겹치기). 예외는 위 표의 렌즈뿐 — 부모 부품(내비 · 스위치)과 한 몸으로 움직이는 선택 표시.

### 9.2 화면별 배치 (D-003 화면 명세의 기준)
| 화면 | 글래스 |
|---|---|
| 홈 | bar · dock · action. 히어로 사진 위 보조 아이콘만 control |
| 도감 목록 · 검색 | bar · dock. 카드 · 검색 · 필터 칩은 Solid, 필터 시트는 sheet |
| 칵테일 상세 | 사진 위 control(뒤로 · 즐겨찾기) · action. 별점 · 출처는 Solid 배지. 레시피 · 맛 · 리뷰는 Solid |
| 추천 | 입력 · 진행 · 결과는 Solid. 업로드 · 결과 사진 위 아이콘만 control |
| 커뮤니티 | bar · dock · 글쓰기 action. 글 · 댓글은 Solid |
| 글쓰기 · 로그인 · 가입 · 전문가 신청 | 공통 내비만. 폼 전체 Solid, 입력 중 반사광 · 굴절 없음 |
| 내 정보 · 관리자 | 공통 내비만 |

### 9.3 구현
- 프리미티브 `<Glass as="…" variant="bar|dock|control|action|sheet">`와 역할 부품 `GlassNav`(내비 캡슐 + 선택 렌즈) · `GlassLens`(스위치 손잡이 등)로만 구현한다(모두 `design-system/glass/`). 개별 컴포넌트가 `backdrop-filter`를 직접 쓰지 않는다. `--kt-glass-bevel`(box-shadow)은 컴포넌트가 써도 된다.
- 레이어: ① `backdrop-filter: blur() [url(#굴절)] saturate()` — 블러 다음에 굴절(반대 순서는 블러가 사라진다) ② 틴트 ③ 베벨(안쪽 위 하이라이트 · 아래 그늘) ④ 뜬 그림자 ⑤ 반사광(`::after`, liquid · 포인터 입력 때만).
- 틴트 불투명도 `--kt-glass-alpha-*`는 `npm run tokens`가 계산한다: 검정 · 흰 배경 둘 다에서 글자 4.5:1(아이콘 전용 3:1)을 넘는 최소값 + 4%p, 재질 하한과 비교해 큰 값. **손으로 낮추지 않는다.**
- 가장자리 굴절: 요소 크기 · 모서리로 거리장(SDF) 변위 맵을 캔버스에 만들어 SVG `feDisplacementMap`(body에 포털)으로 건다. 가장자리일수록 **안쪽** 픽셀을 끌어오고 베벨 폭 안쪽은 변위 0. 크기가 바뀔 때만 다시 만든다(ResizeObserver).
- 굴절은 **liquid + Chromium 데스크톱**에서만 켠다. 다른 엔진은 `url()` 때문에 블러까지 무효가 될 수 있다.
- 미지원(`@supports not (backdrop-filter: blur(1px))`) · lite → 같은 틴트의 불투명 표면.
- 예산: 한 화면에 동시에 보이는 글래스 **4개**, 그중 굴절 **2개** (개발 모드 콘솔 경고). 렌즈(`GlassLens`)는 굴절 수에만 센다 — 표면 수는 부모 부품 하나.
- 굴절 강도 상한: 강도(`feDisplacementMap scale`)가 베젤 폭의 약 1.5배를 넘으면 변위가 접혀 안쪽 획이 가장자리에 한 번 더 비친다(잔상). 누름 · 이동 중 부풀기도 이 안에서 [D-006 E8].
- 선택 렌즈(`GlassNav`): 바깥 재질은 nav 자신이 아니라 형제 면에 둔다 — nav가 `backdrop-filter`를 가지면 backdrop root가 되어 렌즈가 반투명 캡슐만 표본으로 써 원래 글자와 겹쳐 보인다. 쌓임은 면 → 항목 → 렌즈(굴절할 때만 항목 위). 선택 항목은 `aria-current`로 찾고 렌즈는 `aria-hidden`. 항목은 같은 너비로(렌즈 크기 고정 = 변위 맵 재생성 없음).
- 모션: §5.1. 렌즈 이동은 `LensMover`(스프링 키프레임 · 속도만큼 늘어남 최대 28% · 이동 중에만 굴절 강도 증가), 누름은 CSS 전환(`:active` = Standard fast, 놓음 = Expressive fast) + control 굴절 ×1.4.

## 10. 컴포넌트 목록 (구현 대상)

| 그룹 | 컴포넌트 |
|---|---|
| 액션 | Button(filled · tonal · outlined · text · elevated), IconButton, FAB, ExtendedFAB, SegmentedButton |
| 선택 | Chip(assist · filter · input · suggestion), Checkbox, Switch, Slider(맛 필터), Radio |
| 입력 | TextField(filled · outlined), Select/Menu, SearchBar, MarkdownEditor(커뮤니티) |
| 컨테이너 | Card(elevated · filled · outlined), Dialog, BottomSheet, List, Divider |
| 내비게이션 | TopAppBar, NavigationBar, NavigationRail, Tabs |
| 피드백 | Snackbar, Badge, LinearProgress, CircularProgress, Skeleton, Tooltip |
| 도메인 | CocktailCard, RatingSplit(전문가/일반), FlavorRadar, RoleBadge, SourceBadge, IngredientChip, AiJobProgress |

각 컴포넌트는 상태 레이어, 포커스 링, 비활성 상태, 라이트/다크, 3개 품질 모드에서 확인한 뒤 완료 처리한다.

## 11. 파일 구조

```
frontend/src/design-system/
├─ tokens/        color.css(생성) · typescale.css · shape.css · elevation.css · motion.css · state.css
├─ quality/       QualityProvider.tsx · detect.ts
├─ theme/         ThemeProvider.tsx
├─ glass/         Glass.tsx · Glass.module.css · refraction.ts(변위 맵)
└─ components/    <Name>/<Name>.tsx · <Name>.module.css · index.ts
```
