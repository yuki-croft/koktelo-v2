# 디자인 시스템

> 소유: Claude (`tokens/` · `theme/` · `quality/` · `glass/`) / GPT (`components/` 및 화면)
> **상태: 잠정안.** 이 문서의 값은 Claude가 혼자 정한 것이라 ADR-017에 따라 [D-001 토론](collab/debates/D-001-design-foundation.md) 결론 전까지 잠정안이다. 각 절의 `[D-001 #n]`이 해당 쟁점이다. 결론이 나면 표시를 `[합의 D-001 #n]`으로 바꾼다.
> 프로토타입 주간: 가장자리 굴절(SVG)과 FPS 자동 강등은 후순위 — 시간이 남으면 D5~D6에 추가
> 레퍼런스: Material Design 3 (https://m3.material.io/develop) + Apple Liquid Glass를 **포인트로만** 사용

## 0. 원칙

1. **토큰 외 값 금지**: 색 · 글꼴 크기 · 모서리 · 그림자 · 모션 시간은 반드시 `--md-sys-*` 또는 `--kt-*` 변수로 쓴다. 컴포넌트 CSS에 `#hex`, `rgb()`, 임의 그림자 값을 직접 쓰지 않는다 (린트로 검사 예정).
2. **M3 구조, 자체 구현**: Material Web(`@material/web`) 웹 컴포넌트는 쓰지 않고, M3 사양(색 역할 · 상태 레이어 · 타이포 · 모양 · 모션)을 따르는 **React 컴포넌트를 직접 만든다** (ADR-005).
3. **리퀴드 글래스는 양념**: 떠 있는 레이어(내비게이션 · FAB · 시트 · 이미지 위 칩)에만 쓴다. 본문 · 목록 · 폼에는 쓰지 않는다.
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

- **한글 보정**: display/headline 굵기 600, body 행간 +2px, `word-break: keep-all`.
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

`<html data-quality="liquid|standard|lite">`. 사용자 설정이 `auto`이면 다음 순서로 결정한다.

1. `prefers-reduced-transparency: reduce` → `lite`
2. `navigator.deviceMemory ≤ 4` 또는 `hardwareConcurrency ≤ 4` → `lite`
3. `prefers-reduced-motion: reduce` → `standard` (모션 추가 축소)
4. Chromium 계열 데스크톱 → `liquid`, 그 외 → `standard`
5. (선택) 첫 3초 동안 프레임 측정 결과 평균 < 45fps면 한 단계 낮춤

| 항목 | liquid | standard | lite |
|---|---|---|---|
| 글래스 표면 | 블러 + 채도 + **가장자리 굴절**(SVG 변위 필터) + 하이라이트 | 블러 + 채도 | **불투명** `surface-container-high` + 1px `outline-variant` |
| 포인터 반사광 | O (rAF 1회/프레임) | X | X |
| 페이지 전환 | View Transitions + 강조 이징 | 페이드 | 즉시 |
| 스켈레톤 | 쉬머 애니메이션 | 쉬머 | 정적 회색 |
| 그림자 | level 토큰 | level 토큰 | level 0~1만 |
| 이미지 | 고해상도 | 고해상도 | 작은 썸네일 우선, 지연 로딩 |

- 설정 위치: 내 정보 > 설정 (세그먼트 버튼: 자동 / 리퀴드 / 보통 / 저성능). 로그인 사용자는 서버(`users.quality_pref`)에 저장.
- 테마와 품질은 독립적이다 (라이트 × 저성능 가능).

## 9. 리퀴드 글래스 규칙 [D-001 #7]

### 9.1 사용 위치 (이 목록 외 사용 금지 — 추가 · 삭제는 디자인 토론으로)
1. 상단 앱 바 (스크롤해서 콘텐츠 위에 떠 있을 때만)
2. compact 하단 내비게이션 바 (떠 있는 캡슐형)
3. FAB / 확장 FAB (글쓰기, 추천받기)
4. 바텀 시트 · 다이얼로그 표면
5. 이미지 위 오버레이 칩 · 아이콘 버튼 (상세 히어로의 즐겨찾기, 평점 배지)
6. ~~홈 히어로의 "오늘의 칵테일" 카드 프레임~~ — 잠정 제외 (D-001 #7 A′: 콘텐츠 계층이라 HIG 원칙과 어긋남)

**금지**: 목록 카드, 게시글 본문, 폼 입력 필드, 표, 긴 텍스트 영역.

### 9.2 구현
- 프리미티브 컴포넌트 `<Glass as="nav|div|button" variant="bar|fab|sheet|chip|hero">` 하나로만 구현한다. 개별 컴포넌트가 `backdrop-filter`를 직접 쓰지 않는다.
- 레이어 구성: ① 배경 굴절/블러(`backdrop-filter`) ② 틴트(표면 색 55~72% 불투명도) ③ 안쪽 하이라이트(`inset` 1px 밝은 테두리) ④ 반사광(`::after` 방사형 그라데이션, liquid만).
- 가장자리 굴절(`backdrop-filter: url(#kt-refract)`)은 **Chromium에서만** 동작하므로, 미지원 브라우저는 자동으로 블러 단계로 떨어진다.
- `@supports not (backdrop-filter: blur(1px))` → lite 스타일로 폴백.
- 텍스트 대비: 글래스 위 텍스트는 틴트 불투명도를 높여 4.5:1 이상을 보장한다 (밝은 이미지 위에서 테스트 필수).
- 성능: 한 화면에 동시에 보이는 글래스 표면 최대 **4개**.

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
├─ quality/       QualityProvider.tsx · detect.ts · refract-filter.svg
├─ theme/         ThemeProvider.tsx
├─ glass/         Glass.tsx · Glass.module.css
└─ components/    <Name>/<Name>.tsx · <Name>.module.css · index.ts
```
