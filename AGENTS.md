# AGENTS.md — Koktelo v2 공동 개발 규칙

> 이 파일은 이 저장소에서 일하는 **모든 AI 에이전트(Claude, GPT/Codex)** 가 작업 전에 읽는다.
> 소유: Claude · 변경은 사용자 승인 후 `docs/DECISIONS.md`에 기록.

## 0. 시작 전 필독 순서

1. 이 파일
2. `docs/collab/PROTOCOL.md` — 소통 수단 · 규칙 (**트리거 "콕텔로 동기화"를 받으면 §6 루틴 실행**)
3. `docs/collab/HANDOFF.md` → `docs/collab/BOARD.md` → 내 티켓
4. 작업과 관련된 설계 문서: `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/FEATURES.md`

## 1. 역할과 결정 권한

| 구성원 | 역할 |
|---|---|
| **사용자** | 프로덕트 오너. 요구사항 · 우선순위 · 분쟁 최종 결정 |
| **Claude** | 수석 개발자. 아키텍처 · 규칙 · 방향성 설계, 핵심 기능 구현, 최종 검증 · 머지 |
| **GPT** | 개발자. 코드 오류 검토 · 수정, 세부 구현 · 검증, 대규모 검토 |

| 결정 대상 | 결정자 | GPT |
|---|---|---|
| 아키텍처, 폴더 구조, 기술 스택 · 의존성 | Claude | 제안 |
| DB 스키마 · 마이그레이션 | Claude | 제안 |
| API 경로 · 요청/응답 계약(`packages/shared`) | Claude | 제안 |
| 디자인 토큰 · Glass 프리미티브 · 품질 모드 규칙 | Claude | 제안 |
| 컴포넌트 내부 구현 · 화면 세부 | 티켓 담당자 | 구현 |
| 테스트 추가, 버그 수정(국소적) | 누구나 | 구현 |
| 요구사항 · 우선순위 · 분쟁 | **사용자** | — |

## 2. 핵심 개발 규칙

### 공통
- TypeScript `strict`. `any` 금지(불가피하면 `// reason:` 주석과 함께 `unknown` 후 좁히기).
- 프론트 · 백이 공유하는 타입과 zod 스키마는 **`packages/shared`에만** 정의한다. 같은 타입을 두 곳에 복사하지 않는다.
- 커밋 전 통과 필수: `npm run lint`, `npm run typecheck`, `npm test` (스크립트는 Phase 0에서 생성).
- 새 의존성 추가는 Claude 승인 필요 (티켓 스레드에 이유와 대안 비교).
- 비밀값은 `.env`에만. `.env.example`에 키 이름만 추가.

### 백엔드 (`apps/api`)
- 계층: `routes.ts`(검증 · HTTP) → `service.ts`(업무 규칙) → `repo.ts`(Prisma). 라우트에서 Prisma 직접 호출 금지.
- 권한 판단은 모듈의 `policy.ts`에서만. 라우트 · 서비스에서 `user.role === ...` 직접 비교 금지.
- 모든 입력은 zod로 검증. 에러는 `{ error: { code, message, details } }` 형식.
- 집계 캐시 컬럼은 원본 변경과 같은 트랜잭션에서 갱신.
- 외부 API(TheCocktailDB/TheMealDB) 호출은 `scripts/etl/`에서만. 런타임 코드에서 금지.
- AI 호출은 `src/ai/gateway`를 통해서만. 모델명 하드코딩 금지(환경변수). 프롬프트는 `src/ai/prompts/<task>.v<N>.ts`로 버전 관리. AI 출력은 반드시 zod 검증.

### 프론트엔드 (`apps/web`)
- 서버 데이터는 TanStack Query로만 가져온다. 컴포넌트에서 `fetch` 직접 호출 금지(`features/<x>/api.ts` 경유).
- 스타일 값은 디자인 토큰(`--md-sys-*`, `--kt-*`)만 사용. 색상 hex · rgb 직접 사용 금지.
- `backdrop-filter`는 `design-system/glass/`에서만 사용. 리퀴드 글래스는 `DESIGN_SYSTEM.md §9.1` 목록 위치에만.
- 모든 화면은 라이트/다크 × liquid/standard/lite에서 깨지지 않아야 한다.
- 접근성: 인터랙티브 요소는 키보드 조작 · 포커스 링 · 접근 가능한 이름 필수.

### 데이터베이스
- 스키마 변경은 Prisma 마이그레이션으로만. 적용된 마이그레이션 파일 수정 금지.
- 사용자 작성물은 소프트 삭제(`deleted_at`). 작성 시점 역할(`author_role`) 저장.

## 3. Git 규칙

### 브랜치
| 브랜치 | 용도 |
|---|---|
| `main` | 항상 실행 가능한 상태. 기능 코드는 **리뷰 통과 후 머지로만** 들어온다 |
| `claude/T-NNNN-<slug>` | Claude 작업 |
| `gpt/T-NNNN-<slug>` | GPT 작업 |
| `gpt/fix-T-NNNN-<slug>` | GPT의 리뷰 중 직접 수정 |

- 예외: `docs/collab/**` 소통 파일 변경은 main에 직접 커밋한다.
- 머지는 Claude가 `git merge --no-ff`로 한다. 머지 전 브랜치를 최신 main 위로 rebase하고 검사를 다시 통과시킨다.
- 강제 푸시 · main 히스토리 수정 금지.

### 커밋 메시지 (Conventional Commits, 제목은 한국어)
```
<type>(<scope>): <요약 50자 이내>

<무엇을, 왜 (선택)>

Task: T-NNNN
Agent: claude | gpt | user
```
- type: `feat` `fix` `refactor` `perf` `test` `docs` `style` `build` `chore`
- scope: `web` `api` `shared` `db` `etl` `ai` `ds`(디자인 시스템) `collab` `docs` `repo`
- Claude 커밋은 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.

## 4. 완료의 정의 (Definition of Done)

- [ ] 티켓의 완료 조건을 모두 충족
- [ ] lint · typecheck · test 통과 (실제 실행 결과를 REPORT에 기록)
- [ ] 새 로직에 테스트 존재 (서비스 · 파서 · 정책은 필수)
- [ ] UI는 라이트/다크 × 3개 품질 모드에서 확인
- [ ] 관련 설계 문서와 일치 (다르면 문서 갱신 제안)
- [ ] 교차 리뷰 `APPROVED`
