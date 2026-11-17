# AGENTS.md — Koktelo v2 공동 개발 규칙

> 이 파일은 이 저장소에서 일하는 **모든 AI 에이전트(Claude, GPT/Codex)** 가 작업 전에 읽는다.
> 소유: Claude · 변경은 사용자 승인 후 `docs/DECISIONS.md`에 기록.
> 현재 모드: **1주 스프린트 (2026-11-17 ~ 11-23)** — main 단일 브랜치 + 경로 소유 + 동시 작업 (ADR-013)

## 0. 시작 전 필독 순서

1. 이 파일
2. `docs/collab/PROTOCOL.md` — 소통 수단 · 규칙 (**트리거 "콕텔로 동기화"를 받으면 §6 루틴 실행**)
3. `docs/collab/HANDOFF.md` → `docs/collab/BOARD.md` → 내 티켓
4. 관련 설계 문서: `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/FEATURES.md`(§0 MVP 범위 먼저), `docs/ROADMAP.md`

## 1. 역할과 결정 권한

| 구성원 | 역할 |
|---|---|
| **사용자** | 프로덕트 오너. 요구사항 · 우선순위 · 분쟁 최종 결정. **GitHub 업로드(push)는 사용자만** |
| **Claude** | 수석 개발자. 아키텍처 · 규칙 · 방향성, 백엔드 핵심 기능(데이터 · AI · 인증 · 커뮤니티 로직), 디자인 토큰 · 글래스, 최종 검증 |
| **GPT** | 개발자. 프론트엔드 화면 · 컴포넌트 세부 구현, 위임받은 백엔드 세부 구현, 코드 오류 검토 · 수정, 대규모 검토 |

| 결정 대상 | 결정자 | GPT |
|---|---|---|
| 아키텍처, 폴더 구조, 기술 스택 · 의존성 추가 | Claude | 제안 |
| DB 스키마 · Flyway 마이그레이션 | Claude | 제안 |
| API 경로 · 요청/응답 DTO (= OpenAPI 계약) | Claude | 제안 |
| 디자인 토큰 · Glass · 품질 모드 규칙 | Claude | 제안 |
| 컴포넌트 · 화면 내부 구현 | GPT | 구현 |
| 테스트 추가, 국소적 버그 수정 | 누구나 | 구현 |
| 요구사항 · 우선순위 · 분쟁 | **사용자** | — |

## 2. 개발 규칙

### 백엔드 (`backend/`, Spring Boot 3.5 · Java 21)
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
- API 타입은 `npm run gen:api`로 생성한 `src/shared/api/schema.d.ts`만 사용. **생성 파일 직접 수정 금지**, 같은 타입 수동 재정의 금지.
- 서버 데이터는 TanStack Query로만. 컴포넌트에서 `fetch` 직접 호출 금지(`features/<x>/api.ts` 경유).
- 스타일 값은 토큰(`--md-sys-*`, `--kt-*`)만. 색상 hex · rgb 직접 사용 금지.
- `backdrop-filter`는 `design-system/glass/`에서만. 글래스 사용 위치는 `DESIGN_SYSTEM.md §9.1` 목록만.
- 모든 화면: 라이트/다크 × liquid/standard/lite에서 깨지지 않을 것. 인터랙티브 요소는 키보드 조작 · 포커스 링 · 접근 가능한 이름 필수.
- `any` 금지. 확인 명령: `cd frontend && npm run lint && npm run typecheck && npm test`.

### 공통
- 새 의존성은 Claude 승인 필요 (티켓 스레드에 이유).
- 사용자 작성물은 소프트 삭제(`deleted_at`), 작성 시점 역할(`author_role`) 저장.

## 3. 경로 소유와 Git 규칙 (스프린트 모드)

### 경로 소유 — 자기 소유 경로만 수정한다
| 경로 | 소유 |
|---|---|
| `backend/**` | Claude — 단, 티켓으로 위임된 파일은 그 티켓 담당 (예: T-0011 → `etl/normalize/MeasureParser*.java`) |
| `frontend/src/design-system/{tokens,theme,quality,glass}/**` | Claude |
| `frontend/**` (위 제외) | GPT |
| `frontend/src/shared/api/schema.d.ts` | 생성물 — `npm run gen:api`로만 갱신 (누구나) |
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/*.md` | Claude (단 `docs/V1_PARITY.md`는 GPT) |
| `docs/collab/tasks/*` 스레드 | 양쪽 — **추가만** |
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
- scope: `be` `fe` `db` `etl` `ai` `ds`(디자인 시스템) `collab` `docs` `repo`
- Codex와 Claude Code는 같은 git 사용자로 커밋하므로 **`Agent:` 트레일러가 작성자 구분의 유일한 근거**다. 누락 금지.
- Claude 커밋은 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.

## 4. 완료의 정의 (Definition of Done)

- [ ] 티켓의 완료 조건 충족, `FEATURES.md §0` 후순위 기능을 몰래 추가하지 않음
- [ ] 자기 영역 빌드 · 린트 · 테스트 통과 (실제 실행 결과를 REPORT에 기록)
- [ ] 새 로직에 테스트 존재 (서비스 · 파서 · 정책은 필수)
- [ ] UI는 라이트/다크 × 3개 품질 모드 확인
- [ ] 교차 리뷰에서 P0 · P1 없음
