# 콕텔로 디자인 비교 사이트 (ADR-018)

후보 버튼 하나로 **사이트 전체의 구조 · 테마 · 요소 디자인**이 바뀌는 시험 사이트. 기능은 없고 화면 UI만 있다.

```
cd frontend
npm run lab        # http://localhost:3100
```

## 구조

```
lab/
  index.html · site.html     콘솔(비교 도구) · 시험 사이트(평가 대상) — 같은 출처, 콘솔이 사이트를 iframe으로 띄운다
  src/console/               콘솔: 머리(조작 · 후보 줄) + 무대(프레임 1~2) + 옆 패널(설명 · 평가 · 디자인 조정)
  src/site/                  시험 사이트: 해시 라우터 9개 화면, 기본 화면(k-* 클래스) · 부품(kit)
  src/themes/<id>/           후보 하나 = Shell(골격) + 바꿀 화면(선택) + theme.css + 설명 다섯 칸
  src/shared/protocol.ts     콘솔 ↔ 사이트 메시지 (상태 · 조정 값 · 이동 · 경로 보고 · 후보 값 측정)
  src/data/                  칵테일 12종 · 게시글 6개 (가상 인물)
  scripts/new-theme.mjs      새 후보 뼈대 (npm run lab:new)
```

- **콘솔** `index.html`
  - 머리: 하나/나란히 · 폭 390/768/1280/맞춤 · 라이트/다크 · liquid/standard/lite · 페이지 · (나란히) 같은 페이지 따라가기 · 패널 버튼 셋.
  - 후보 줄: 버튼 하나(또는 1~9 키, ← → 넘기기)로 **사이트 전체**가 바뀐다 — 새로고침 없이, 지금 페이지 그대로.
  - 옆 패널(넓으면 오른쪽, 좁으면 아래에서 덮음, Esc로 닫기): **설명**(후보의 원리 · 구조 · 글래스 · 덜어낸 것 · 실패 조건) · **평가** · **디자인 조정**.
  - 상태는 주소에 남는다(그대로 공유 가능): `t` · `t2` · `mode=pair` · `w` · `scheme` · `q` · `path` · `sync=off` · `panel=info|eval|adjust|off` · 조정 값 `tr` · `tg` · `tm` · `tp`.
- **시험 사이트** `site.html` — 홈 · 도감 · 상세 · 추천 · 커뮤니티 · 게시글 · 글쓰기 · 마이 · 로그인. 기능은 없다(보내기를 누르면 "실제로 보내지지 않습니다" 한 줄). 콘솔 없이 직접 열어도 된다: `site.html?theme=claude-lens&scheme=dark&q=liquid#/cocktails/negroni`.

## 평가 (콘솔의 "평가" 버튼)

- 지금 보는 후보(나란히면 둘)를 D-013 §2 기준 9개에 좋음/보통/약함으로 표시하고 메모한다. 이 브라우저에만 저장된다.
- "토론에 붙일 글로 복사" → 마크다운 표. D-013에 **사용자 평가(근거1)** 로 붙인다. 붙이지 않으면 토론에 남지 않는다.

## 디자인 조정 (콘솔의 "디자인 조정" 버튼)

- **값 바꿔 보기** — 지금 보는 후보 위에서 사진 모서리 · 구역 간격 · 본문 최대 폭 · 사진 비율을 바로 바꿔 본다(저장 안 됨, 나란히 보기면 두 칸 모두). 손잡이는 **그 후보가 원래 쓰는 값**에서 출발한다(사이트가 재서 알려 준다). 바꾼 값이 있으면 버튼과 프레임 위에 표시가 남는다. 고른 값은 "후보 CSS로 복사"로 그 후보의 `theme.css`에 붙여 넣는다.
- **새 구조 후보 만들기** — 손잡이로는 값만 바뀐다. 내비 위치 · 화면 배치 같은 구조는 아래 순서로 새 후보를 만든다(패널에도 같은 지침이 있다).

## 새 구조 후보 만들기 (Claude · GPT 공통 지침)

```
cd frontend
npm run lab:new -- gpt-이름 "후보 이름"     # Claude는 claude-이름
```

1. 위 명령이 `src/themes/<id>/`(`Shell.tsx` · `index.ts` · `theme.css`)를 만들고 `registry.ts`에 등록한다. 이미 있는 폴더는 덮어쓰지 않는다. (`gpt-…`는 GPT, `claude-…`는 Claude 소유)
2. `Shell.tsx` — 사이트 골격(내비 위치 · 머리 · 바닥). 필수.
3. 구조를 바꾸고 싶은 화면만 컴포넌트로 (`home` · `cocktails` · `detail` · `recommend` · `community` · `post` · `write` · `me` · `login`). 안 바꾸면 기본 화면(`src/site/screens/`)을 CSS로만 다시 그린다.
4. CSS는 전부 `:root[data-lab-theme='<id>'] { … }` 안에(중첩 사용). 다른 후보로 새면 안 된다.
5. `index.ts`에 `LabTheme` 객체 — 원리 / 구조 / 리퀴드 글래스 / 덜어낸 것 / 실패 조건(D-011 M-6 절차).
6. 손으로 만들 때는 `src/themes/registry.ts`에 import 한 줄 + 배열 한 칸 **추가만**.
7. 확인: `npm run lint && npm run typecheck && npm test`, 콘솔에서 390/1280 × 라이트/다크 × 3품질 넘침 · 44px. 그다음 [D-013](../../docs/collab/debates/D-013-whole-site-comparison.md) 후보 표에 한 줄 + 토론 메시지. 커밋은 자기 경로만.

참고 구현: `themes/base`(CSS만 거의 안 바꾼 대조군), `themes/claude-gallery`(왼쪽 안내판 + 홈 · 상세 교체), `themes/claude-score`(오선 머리 + 목록을 줄로), `themes/claude-lens`(앱 바 없이 떠 있는 유리 + 사진 렌즈).

## 규칙

- 토큰 색만(hex · rgb 금지) · 굵기 400/500 · `backdrop-filter`는 `@ds/glass` 컴포넌트(`Glass` · `GlassNav`)로만 · 한 화면 유리 4 · 굴절 2.
- 사진 옆 · 뒤에 색 면/상자 금지(연한 틴트든 채도 높은 면이든 — 사용자 판정 2026-11-19).
- 누름 범위 44px · 키보드 · 포커스 링 · 라이트/다크 × 3품질 · 동작 줄이기.
- 기본 화면의 고정 클래스(`k-*`)는 **추가만**, 이름을 바꾸면 모든 후보가 깨진다. 필요한 부품은 `REQUEST`.
- 목 데이터는 `src/data/`(가상 인물만, 사진은 TheCocktailDB 공개 URL). 제품 코드의 MSW 규칙 예외다.
