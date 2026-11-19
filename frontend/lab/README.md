# 콕텔로 디자인 실험 사이트 (ADR-018)

**웹사이트 자체가 디자인 실험장이다.** 콕텔로 사이트(홈 · 도감 · 상세 · 추천 · 커뮤니티 · 게시글 · 글쓰기 · 마이 · 로그인)를 그대로 둘러보다가,
사이트 안의 **"디자인" 페이지**(`#/design`, 모든 디자인의 내비에 있다)에서 디자인 패턴을 고르면 **사이트 전체**의 구조 · 테마 · 요소가 한 번에 바뀐다.
고른 디자인은 페이지를 옮겨도, 다시 열어도 그대로다. 기능은 없고 화면 UI만 있다.

```
cd frontend
npm run lab        # http://localhost:3100  → 사이트 첫 화면, 내비의 "디자인"으로
```

## 구조

```
lab/
  index.html            디자인 실험 사이트 (주인공)
  compare.html          나란히 비교 도구 (보조) — 두 디자인을 같은 페이지 · 폭으로, 사이트를 iframe 두 칸으로 띄운다
  src/site/             사이트: 해시 라우터 10개 화면(9 + 디자인), 기본 화면(k-* 클래스) · 부품(kit)
    design.ts           디자인 상태(디자인 · 라이트/다크 · 품질 · 조정 값) — 주소 > 저장값 > 기본값, 바뀌면 저장 · 주소 갱신
    screens/Design.tsx  디자인 페이지: 지금 디자인 · 디자인 고르기 · 보기 · 값 조정 · 평가 · 새 디자인 만들기 · 나란히 비교 링크
  src/themes/<id>/      디자인 하나 = Shell(골격) + 바꿀 화면(선택) + theme.css + 설명 다섯 칸
  src/console/          나란히 비교 도구
  src/shared/           도구 ↔ 사이트 메시지(protocol) · 평가 · 지침(guide)
  src/data/             칵테일 12종 · 게시글 6개 (가상 인물)
  scripts/new-theme.mjs 새 디자인 뼈대 (npm run lab:new)
```

## 디자인 페이지 (`#/design`)

1. **지금 디자인** — 원리 · 구조 · 리퀴드 글래스 · 덜어낸 것 · 실패 조건.
2. **디자인 고르기** — "이 디자인으로" 한 번에 사이트 전체가 바뀐다(View Transition, 동작 줄이기면 즉시). 바로 아래 "둘러보기"로 모든 페이지를 확인.
3. **보기** — 라이트/다크 · liquid/standard/lite.
4. **값 조정** — 사진 모서리 · 구역 간격 · 본문 최대 폭 · 사진 비율. 손잡이는 지금 디자인이 원래 쓰는 값에서 출발하고, 바꾼 값은 모든 페이지에 적용 · 저장된다. "디자인 CSS로 복사" → 그 디자인의 `theme.css`에 붙여 넣기.
5. **평가** — D-013 기준 9개에 좋음/보통/약함 + 메모. "토론에 붙일 표 복사" → D-013에 **사용자 평가(근거1)** 로 붙인다. 붙이지 않으면 토론에 남지 않는다.
6. **새 디자인 만들기** — 아래 지침과 같은 내용.
7. **두 디자인 나란히 보기** — `compare.html` 열기.

공유 링크: 사이트 주소에 상태가 남는다 — `/?theme=claude-lens&scheme=dark&q=liquid#/cocktails/negroni` (조정 값 `tr` · `tg` · `tm` · `tp`).

## 나란히 비교 도구 (`compare.html`, 보조)

하나/나란히 · 폭 390/768/1280/맞춤 · 라이트/다크 · 품질 · 페이지 · 같은 페이지 따라가기 · 옆 패널(설명 · 평가 · 디자인 조정). 디자인 버튼(1~9 키, ← →)은 칸 안의 사이트만 바꾸고, 사이트에 저장된 디자인은 건드리지 않는다.
주소: `t` · `t2` · `mode=pair` · `w` · `scheme` · `q` · `path` · `sync=off` · `panel=info|eval|adjust|off` · `tr` · `tg` · `tm` · `tp`.

## 새 디자인 만들기 (Claude · GPT 공통 지침)

```
cd frontend
npm run lab:new -- gpt-이름 "후보 이름"     # Claude는 claude-이름
```

1. 위 명령이 `src/themes/<id>/`(`Shell.tsx` · `index.ts` · `theme.css`)를 만들고 `registry.ts`에 등록한다. 이미 있는 폴더는 덮어쓰지 않는다. (`gpt-…`는 GPT, `claude-…`는 Claude 소유)
2. `Shell.tsx` — 사이트 골격(내비 위치 · 머리 · 바닥). 필수. **내비는 `NAV`를 그대로 써서 "디자인"(`/design`) 링크가 반드시 있어야 한다** — 없으면 그 디자인에서 다른 디자인으로 돌아갈 길이 없다.
3. 구조를 바꾸고 싶은 화면만 컴포넌트로 (`home` · `cocktails` · `detail` · `recommend` · `community` · `post` · `write` · `me` · `login` · `design`). 안 바꾸면 기본 화면(`src/site/screens/`)을 CSS로만 다시 그린다.
4. CSS는 전부 `:root[data-lab-theme='<id>'] { … }` 안에(중첩 사용). 다른 후보로 새면 안 된다.
5. `index.ts`에 `LabTheme` 객체 — 원리 / 구조 / 리퀴드 글래스 / 덜어낸 것 / 실패 조건(D-011 M-6 절차).
6. 손으로 만들 때는 `src/themes/registry.ts`에 import 한 줄 + 배열 한 칸 **추가만**.
7. 확인: `npm run lint && npm run typecheck && npm test`, 사이트 디자인 페이지에서 골라 10개 화면을 390/1280 × 라이트/다크 × 3품질로 둘러보며 넘침 · 44px. 그다음 [D-013](../../docs/collab/debates/D-013-whole-site-comparison.md) 후보 표에 한 줄 + 토론 메시지. 커밋은 자기 경로만.

참고 구현: `themes/base`(CSS만 거의 안 바꾼 대조군), `themes/claude-gallery`(왼쪽 안내판 + 홈 · 상세 교체), `themes/claude-score`(오선 머리 + 목록을 줄로), `themes/claude-lens`(앱 바 없이 떠 있는 유리 + 사진 렌즈).

## 규칙

- 토큰 색만(hex · rgb 금지) · 굵기 400/500 · `backdrop-filter`는 `@ds/glass` 컴포넌트(`Glass` · `GlassNav`)로만 · 한 화면 유리 4 · 굴절 2.
- 사진 옆 · 뒤에 색 면/상자 금지(연한 틴트든 채도 높은 면이든 — 사용자 판정 2026-11-19).
- 누름 범위 44px · 키보드 · 포커스 링 · 라이트/다크 × 3품질 · 동작 줄이기.
- 기본 화면의 고정 클래스(`k-*`)는 **추가만**, 이름을 바꾸면 모든 후보가 깨진다. 필요한 부품은 `REQUEST`.
- 목 데이터는 `src/data/`(가상 인물만, 사진은 TheCocktailDB 공개 URL). 제품 코드의 MSW 규칙 예외다.
