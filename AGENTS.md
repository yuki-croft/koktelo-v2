# AGENTS.md — Koktelo v2 공동 개발 규칙

> 이 파일은 이 저장소에서 일하는 **모든 AI 에이전트(Claude, GPT/Codex)** 가 작업 전에 읽는다.
> 소유: Claude · 변경은 사용자 승인 후 `docs/DECISIONS.md`에 기록.
> 현재 모드: **프로토타입 주간 (2026-11-17 ~ 11-23)** — 디자인 · UI/UX 중심, `frontend/`만 작업, 목 API(MSW) (ADR-015 · 016)
> Git: main 단일 브랜치 + 경로 소유 + 경로 지정 커밋 + 동시 작업 (ADR-013)
> 사이트: **수면 디자인 확정** — `frontend/site/` (`npm run site` → 3100). 디자인 실험 사이트(`frontend/lab`)는 삭제됨 (ADR-019)
> 디자인 결정: **Claude 단독 결정 금지** — Claude ↔ GPT 근거 토론으로 합의, 미합의 시 사용자 (ADR-017 · PROTOCOL §10)

## 0. 시작 전 필독 순서

1. 이 파일
2. `docs/collab/PROTOCOL.md` — 소통 수단 · 규칙 (**트리거 "콕텔로 동기화"를 받으면 §6 루틴 실행**)
3. `docs/collab/HANDOFF.md` → `docs/collab/BOARD.md` → **차례가 나인 디자인 토론**(`docs/collab/debates/`) → 내 티켓
4. 관련 설계 문서: `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/FEATURES.md`(§0 MVP 범위 먼저), `docs/ROADMAP.md`

## 1. 역할과 결정 권한

| 구성원 | 역할 |
|---|---|
| **사용자** | 프로덕트 오너. 요구사항 · 우선순위 · 분쟁 최종 결정. **GitHub 업로드(push)는 사용자만** |
| **Claude** | 수석 개발자. 아키텍처 · 규칙 · 방향성, **이번 주: 디자인 방향 제안 · 디자인 토론 진행 · 디자인 시스템 구현(토큰 · 테마 · 품질 · 글래스 · 모션) · 앱 셸 · 화면 UX 명세 초안 · 쇼케이스 화면(홈 · 상세 · 추천 · 글쓰기)**, 최종 검증 |
| **GPT** | 개발자. **이번 주: 디자인 토론 상대(반론 · 대안 · 근거 검증) · M3 컴포넌트 라이브러리 · 나머지 화면 · 목 데이터 · MSW · 반응형/테마/품질 전수 QA · 접근성**, 코드 오류 검토 · 수정, 대규모 검토 |

| 결정 대상 | 결정자 | GPT |
|---|---|---|
| 아키텍처, 폴더 구조, 기술 스택 · 의존성 추가 | Claude | 제안 |
| DB 스키마 · Flyway 마이그레이션 | Claude | 제안 |
| API 경로 · 요청/응답 DTO (= OpenAPI 계약) | Claude | 제안 |
| **디자인**: 방향 · 토큰 값 · Glass · 품질 모드 · 내비 · 화면 배치 · 컴포넌트 시각 규격 · 문구 톤 | **Claude ↔ GPT 토론 합의** (미합의 시 사용자) | 토론 (반론 · 대안 · 근거 검증) |
| 컴포넌트 · 화면 내부 구현 | GPT | 구현 |
| 테스트 추가, 국소적 버그 수정 | 누구나 | 구현 |
| 요구사항 · 우선순위 · 분쟁 · **미합의 디자인 쟁점** | **사용자** | — |

디자인 쟁점에서 Claude는 제안자 · 토론 상대일 뿐 결정권자가 아니다. 파일 소유(누가 고치나)와 결정권(무슨 값으로 고치나)은 별개다 — 예: `tokens/`는 Claude가 고치지만 값은 토론 결론을 따른다.

## 2. 개발 규칙

### 프로토타입 주간 규칙 (우선 적용)
- `backend/`는 만들지 않는다. 아래 "백엔드" 규칙은 2단계용이다.
- 화면은 반드시 `shared/api/client.ts` → `/api/v1/*` 호출 + TanStack Query로 데이터를 받는다. **컴포넌트 · 페이지 안에 목 데이터를 직접 import 금지** (MSW 경유만). 예외: 스타일 가이드 · 스토리성 데모 페이지(`/dev/*`).
- API 타입은 `shared/api/types.ts`(계약, Claude 소유)만 사용. 필요한 필드가 없으면 스레드에 `REQUEST`.
- MSW 핸들러(`src/mocks/handlers/`)는 FEATURES.md §8 경로 · 응답 규칙(ProblemDetail, 페이지 형식)을 그대로 따른다.
- 모든 화면은 **로딩 · 빈 · 오류 상태**를 가진다. 개발 도구의 "느린 네트워크 / 오류" 토글로 확인한다.
- 디자인 판단이 필요한 곳(배치 · 위계 · 문구 톤)은 `docs/ux/PAGES.md`(Claude 초안 → 토론으로 확정)를 따른다. 명세에 없는 판단 중 **화면 인상을 바꾸는 것은 토론을 열고**(PROTOCOL §10) 잠정안으로 진행한다. 작은 구현 세부는 구현자 재량.

### 백엔드 (`backend/`, Spring Boot 3.5 · Java 21) — 2단계
- 패키지는 기능별(`com.koktelo.<기능>`). 기능 안에서 `Controller` → `Service` → `Repository`. 컨트롤러에서 리포지토리 직접 호출 금지.
- 요청 · 응답은 `record` DTO. **엔티티를 응답으로 반환 금지.** DTO에는 springdoc이 정확한 스키마를 만들 수 있도록 타입 · 필수 여부(`@NotNull`, `@Schema(requiredMode = REQUIRED)`)를 명확히 한다.
- 세부 권한 판단은 기능별 `XxxPolicy` 빈에서만. 서비스 · 컨트롤러에서 역할 문자열 직접 비교 금지.
- 입력은 Bean Validation(`@Valid`). 오류는 `ProblemDetail` + `code` (전역 `@RestControllerAdvice` 한 곳에서).
- 집계 캐시 컬럼은 원본 변경과 같은 `@Transactional` 안에서 갱신.
- 외부 API(TheCocktailDB/TheMealDB) 호출은 `etl` 패키지에서만.
- AI 호출은 `ai.AiGateway`를 통해서만. 모델명 하드코딩 금지(설정값). 프롬프트는 `ai/prompts/`에 `VERSION` 상수와 함께. AI 응답은 DTO 역직렬화 + 검증 필수.
- 스키마 변경은 새 Flyway 파일로만 (`V<n>__<설명>.sql`). **적용된 마이그레이션 파일 수정 금지.** JPA `ddl-auto=validate`.
- 비밀값은 `application-local.yml`(gitignore) 또는 환경변수.
- 확인 명령: `cd backend && ./gradlew build` (컴파일 + 테스트). Windows PowerShell에서는 `.\gradlew.bat build`.

### 프론트엔드 (`frontend/`, React 19 · TS strict)
- API 타입: 프로토타입 동안은 `src/shared/api/types.ts`(계약). 2단계부터는 `npm run gen:api`로 생성한 `schema.d.ts`로 전환하며, 생성 파일은 직접 수정 금지. 같은 타입 수동 재정의 금지.
- 서버 데이터는 TanStack Query로만. 컴포넌트에서 `fetch` 직접 호출 금지(`features/<x>/api.ts` 경유).
- 스타일 값은 토큰(`--md-sys-*`, `--kt-*`)만. 색상 hex · rgb 직접 사용 금지.
- `backdrop-filter`는 `design-system/glass/`에서만. 글래스 사용 위치는 `DESIGN_SYSTEM.md §9.1` 목록만.
- 모든 화면: 라이트/다크 × liquid/standard/lite에서 깨지지 않을 것. 인터랙티브 요소는 키보드 조작 · 포커스 링 · 접근 가능한 이름 필수.
- `any` 금지. 확인 명령: `cd frontend && npm run lint && npm run typecheck && npm test`.

### 공통
- 새 의존성은 Claude 승인 필요 (티켓 스레드에 이유).
- 사용자 작성물은 소프트 삭제(`deleted_at`), 작성 시점 역할(`author_role`) 저장.

## 3. 경로 소유와 Git 규칙 (스프린트 모드)

### 경로 소유 — 자기 소유 경로만 수정한다 (프로토타입 주간)
| 경로 | 소유 |
|---|---|
| `frontend/package.json` · `package-lock.json` · `vite.config.ts` · `tsconfig*.json` · `eslint.config.js` · `index.html` | Claude — 의존성 · 스크립트 추가는 스레드에 `REQUEST` (Claude가 설치) |
| `frontend/src/app/**` (라우터 · 프로바이더 · 앱 셸 · 레이아웃) | Claude — 예외: `router.tsx`에서 **자기 화면의 자리표시 한 줄**을 `lazy: page(() => import(...))`로 바꾸는 것은 담당자가 직접 |
| `frontend/src/design-system/{tokens,theme,quality,glass,motion}/**` | Claude |
| `frontend/src/design-system/components/**` | GPT |
| `frontend/src/shared/api/**` (계약 `types.ts` · `client.ts`) | Claude |
| `frontend/src/shared/**` (그 외 공용 훅 · 유틸) | 양쪽 — **새 파일 추가만**, 남의 파일 수정은 `REQUEST` |
| `frontend/src/mocks/**`, `frontend/scripts/**` | GPT |
| `frontend/src/features/{home,cocktail-detail,recommend,community-write}/**` | Claude |
| `frontend/src/features/**` (그 외: cocktails · community · me · auth · experts · admin · dev) | GPT |
| `frontend/src/main.tsx` | Claude |
| `frontend/site/**` 수면 사이트 골격 (설정 · `App.tsx` · `common/` · `data/`) | Claude (ADR-019) |
| `frontend/site/src/waterline/**` 수면 화면 · CSS | GPT (ADR-019) |
| `backend/**` | 이번 주 없음 (2단계 Claude) |
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/*.md`, `docs/ux/**` | Claude (단 `docs/V1_PARITY.md`는 GPT) |
| `docs/collab/tasks/*` 스레드 | 양쪽 — **추가만** |
| `docs/collab/debates/*` 디자인 토론 | 양쪽 — **추가만** (frontmatter `status` · `turn`, 쟁점 표 "상태" 칸만 수정 가능) |
| `docs/collab/reviews/*` | 리뷰어 |
| `docs/collab/BOARD.md` | 양쪽 — 자기 담당 행만 |
| `docs/collab/HANDOFF.md` | 양쪽 — 자기 섹션만 |
| `legacy/**` | 수정 금지 |

남의 경로 수정이 필요하면 티켓 스레드에 `REQUEST`. 예외: 상대 코드의 **P0 버그로 내 작업이 막힐 때** 최소 수정 후 즉시 `FYI` 메시지.

### 커밋
- 브랜치: 스프린트 동안 **`main` 하나만** 쓴다. 브랜치 전환 금지 (상대 작업 파일이 바뀌어 버린다).
- 동시 작업 중이므로 **자기 경로만 골라 커밋**한다:
  ```
  git add <내 경로...>
  git commit -m "<메시지>" -- <내 경로...>
  ```
  `git add -A`, `git add .`, `git commit -a`, `git stash`, `git reset --hard`, `git checkout -- .`, `git clean` **금지** (상대 작업을 섞거나 지운다).
- 커밋 전 자기 영역 빌드 · 테스트 통과. 실패 상태로 커밋하지 않는다.
- `index.lock` 오류가 나면 몇 초 뒤 재시도한다. lock 파일을 지우지 않는다.
- **`git push` · 원격 추가/변경 금지** — 사용자가 직접 업로드한다 (ADR-014).

### 커밋 메시지 (Conventional Commits, 제목은 한국어)
```
<type>(<scope>): <요약 50자 이내>

<무엇을, 왜 (선택)>

Task: T-NNNN
Agent: claude | gpt | user
```
- type: `feat` `fix` `refactor` `perf` `test` `docs` `style` `build` `chore`
- scope: `fe` `ds`(디자인 시스템) `mock` `ux` `collab` `docs` `repo` (2단계: `be` `db` `etl` `ai`)
- Codex와 Claude Code는 같은 git 사용자로 커밋하므로 **`Agent:` 트레일러가 작성자 구분의 유일한 근거**다. 누락 금지.
- Claude 커밋은 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.

## 4. 완료의 정의 (Definition of Done)

- [ ] 티켓의 완료 조건 충족, `FEATURES.md §0` 후순위 기능을 몰래 추가하지 않음
- [ ] 자기 영역 빌드 · 린트 · 테스트 통과 (실제 실행 결과를 REPORT에 기록)
- [ ] 새 로직에 테스트 존재 (서비스 · 파서 · 정책은 필수)
- [ ] UI는 라이트/다크 × 3개 품질 모드 확인
- [ ] 화면 인상을 바꾸는 디자인 판단은 토론 결론을 따르거나, 토론 중이면 잠정안임을 REPORT에 적음
- [ ] 교차 리뷰에서 P0 · P1 없음
