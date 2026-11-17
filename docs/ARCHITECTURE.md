# 아키텍처

> 소유: Claude · 변경 시 [DECISIONS.md](DECISIONS.md)에 기록

## 1. 목표 / 비목표

**목표**
1. v1의 모든 기능(홈, 도감, 상세, AI 이미지 추천, 재료 추천, 즐겨찾기, 계정)을 동등 이상으로 이식한다.
2. 외부 API 데이터를 **정제해 DB에 저장**하고, 런타임에는 외부 API에 의존하지 않는다.
3. Gemini를 **로컬 AI(Ollama)** 로 대체한다. AI는 서버에서만 호출한다.
4. **전문가/일반**을 구분하는 커뮤니티를 추가하고, 그 내용을 **도감에 통합**한다.
5. M3 기반 디자인 시스템에 라이트/다크 테마와 리퀴드/보통/저성능 품질 모드를 적용한다.

**비목표 (현 단계)**
- 모바일 네이티브 앱, 실시간 채팅, 결제, 다국어(한국어 우선, 영문 원문만 병기)
- 클라우드 배포 자동화 (로컬 실행 우선, 배포는 Phase 6에서 검토)

## 2. v1 분석 요약

| 기능 | v1 구현 | v1 문제점 → v2 대응 |
|---|---|---|
| 홈 · 오늘의 칵테일 | `random.php` 호출 | 그대로 유지하되 DB에서 랜덤 + "오늘" 고정 시드 |
| 홈 · 인기 칵테일 | `'m'`으로 시작하는 칵테일 앞 8개 | 실제 인기 지표 없음 → 즐겨찾기 · 평점 · 조회 기반 집계 |
| 도감 목록 | 알파벳 24회 병렬 호출 후 클라이언트 필터 | 진입마다 24요청 → 서버 검색 · 필터 · 커서 페이지네이션 |
| 상세 | 모달 + 필요 시 `lookup.php` 추가 호출 | URL 공유 · 뒤로가기 불가 → `/cocktails/:slug` 독립 페이지 (모달 미리보기는 유지 가능) |
| 번역 | 버튼 누를 때마다 Gemini 호출 | ETL 단계에서 미리 번역해 DB 저장 |
| AI 안주 추천 | Gemini → 영문 음식명 → MealDB 검색 | 결과를 `food_pairings`에 저장, 전문가 · 커뮤니티 추천과 병합 |
| AI 이미지 추천 | Gemini가 재료명 제안 → `filter.php` | 재료명 불일치 시 0건 → 태그 어휘 제한 + 임베딩 유사도 점수 |
| 재료 추천 | 재료별 `filter.php` 결과 겹침 수 정렬 | SQL 매칭률(보유/필수 재료) + 대체 재료(상위 분류) |
| 계정 | localStorage에 **평문 비밀번호** | 서버 세션 + argon2id |
| AI 키 | `VITE_GEMINI_API_KEY` → **클라이언트 번들에 노출** | AI 호출은 서버 전용, 키 불필요(로컬) |
| JSON 파싱 | 응답에서 정규식으로 `{...}` 추출 | Ollama 구조화 출력(JSON Schema) + zod 검증 |
| 테마 | 하드코딩 다크 | M3 토큰, 라이트/다크/시스템 |

## 3. 시스템 구성

```mermaid
flowchart LR
  subgraph Browser
    WEB[apps/web<br/>React SPA]
  end
  subgraph Server["실행 데스크톱 (RTX 4070)"]
    API[apps/api<br/>Fastify]
    Q[AI 작업 큐<br/>동시성 1]
    VEC[(메모리 벡터 인덱스)]
    FS[(storage/<br/>업로드 이미지)]
  end
  DB[(PostgreSQL)]
  OLL[Ollama<br/>GPU 추론]
  ETL[ETL 스크립트<br/>fetch → normalize → enrich → load]
  EXT[TheCocktailDB<br/>TheMealDB]

  WEB -- "/api (Vite 프록시, 같은 출처 쿠키)" --> API
  API --> DB
  API --> Q --> OLL
  API --> VEC
  API --> FS
  ETL -- "수집 시에만" --> EXT
  ETL --> OLL
  ETL --> DB
```

- 브라우저는 **자체 API만** 호출한다. 외부 API · AI 호출은 브라우저에서 금지.
- 외부 API는 **ETL 실행 시에만** 호출된다.
- 개발 중에는 Vite 프록시로 `/api` → `http://localhost:4000` 을 연결해 같은 출처(same-origin)로 쿠키를 쓴다.

## 4. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 언어 | **TypeScript (strict)** — 프론트 · 백 공통 | 두 에이전트가 나눠 작업할 때 타입이 계약서 역할을 해 통합 오류를 줄인다 |
| 저장소 | **npm workspaces 모노레포** | 추가 설치 불필요(pnpm 미설치 확인), 공유 패키지로 스키마 공유 |
| 런타임 | Node.js 24 LTS (설치 확인됨) | |
| 프론트 | React 19 + Vite + React Router 7 | v1과 같은 계열, 학습 비용 최소 |
| 서버 상태 | TanStack Query | 캐시 · 재시도 · 로딩 상태를 v1의 수동 sessionStorage 캐시 대신 |
| 폼 | react-hook-form + zod | 서버와 같은 zod 스키마 재사용 |
| 스타일 | CSS Modules + M3 토큰(CSS 변수) | v1(순수 CSS)과 연속성, 토큰 강제 용이 |
| 아이콘 | lucide-react (v1 유지) + 필요 시 Material Symbols | |
| 백엔드 | **Fastify 5** + zod 타입 프로바이더 | 스키마 기반 검증, OpenAPI 자동 생성 |
| DB | **PostgreSQL 17** + `pg_trgm` | 관계형 커뮤니티 데이터, 트라이그램 검색(한글 부분 일치) |
| ORM | **Prisma** | 마이그레이션 · 타입 생성 |
| 벡터 검색 | **임베딩은 DB(`real[]`)에 저장, 검색은 API 메모리에서 코사인** | 데이터 수천 건 규모 → pgvector 불필요, Windows 설치 부담 제거 (ADR-002) |
| 로컬 AI | **Ollama (RTX 4070 GPU)** | 설치 간단, CUDA 자동 사용, 구조화 출력(JSON Schema) 지원 |
| 비밀번호 | `@node-rs/argon2` | Windows 사전 빌드 바이너리 제공 |
| 이미지 | `sharp` | 업로드 리사이즈, AI 입력 크기 제한 |
| 마크다운 | react-markdown + rehype-sanitize | 게시글 렌더링, XSS 방지 |
| 테스트 | Vitest (단위 · API), Playwright (E2E, Phase 6) | |
| 품질 | ESLint + Prettier + `tsc --noEmit` | 커밋 전 필수 통과 |

## 5. 저장소 구조

```
/
├─ AGENTS.md · CLAUDE.md · README.md
├─ package.json              # npm workspaces 루트
├─ apps/
│  ├─ web/                   # React SPA
│  │  └─ src/
│  │     ├─ app/             # 라우터, 프로바이더(Query/Theme/Quality/Auth)
│  │     ├─ design-system/   # 토큰 CSS, M3 컴포넌트, Glass 프리미티브
│  │     ├─ features/        # 기능 단위 (cocktails, ingredients, recommend,
│  │     │                   #   community, experts, me, admin, auth)
│  │     │   └─ <feature>/{api.ts, components/, pages/, hooks/}
│  │     └─ shared/          # 공용 유틸 · 훅 (기능 무관한 것만)
│  └─ api/                   # Fastify 서버
│     ├─ prisma/             # schema.prisma, migrations/, seed
│     ├─ scripts/etl/        # fetch · normalize · enrich · load
│     └─ src/
│        ├─ app.ts · server.ts
│        ├─ plugins/         # auth(session), errors, rate-limit, multipart
│        ├─ modules/<name>/  # routes.ts · service.ts · repo.ts · policy.ts
│        │   # auth, users, cocktails, ingredients, recommend, community,
│        │   # experts, moderation, notifications, media, admin
│        └─ ai/              # gateway, queue, prompts/, schemas/, vector-index
├─ packages/
│  └─ shared/                # zod 스키마 · DTO 타입 · enum · 상수 (프론트/백 공용)
├─ docs/                     # 설계 문서, collab/(소통)
├─ legacy/koktelo-v1/        # v1 원본 (읽기 전용)
├─ data/                     # (gitignore) ETL 원본 JSON 스냅샷
└─ storage/                  # (gitignore) 업로드 파일
```

### 백엔드 계층 규칙
`routes.ts`(입출력 검증 · HTTP) → `service.ts`(업무 규칙) → `repo.ts`(Prisma 쿼리).
권한 판단은 `policy.ts`에 모은다 (예: `canWritePost(user, board)`). 라우트에서 직접 역할을 비교하지 않는다.

## 6. 데이터 파이프라인 (ETL)

외부 API 데이터는 **한 번 수집 → 정제 → 보강 → 적재**한다. 각 단계는 독립 실행 · 재실행(멱등) 가능해야 한다.

| 단계 | 명령(예정) | 하는 일 | 산출물 |
|---|---|---|---|
| 1. fetch | `npm run etl:fetch` | 칵테일(알파벳 전수 + lookup), 재료 · 카테고리 · 잔 · 알코올 목록, MealDB 음식 수집. 요청 간 지연 + 재시도 | `data/raw/*.json` (gitignore) |
| 2. normalize | `npm run etl:normalize` | 공백 · 대소문자 정리, 재료 별칭 통합(예: `lime juice`/`Lime Juice`), 계량 파싱(`1 1/2 oz` → 45 ml), 재료 분류(spirit/liqueur/mixer…) · 상위 재료(예: Light rum → Rum) | `data/normalized/*.json` |
| 3. enrich | `npm run etl:enrich` | 로컬 AI: 한국어 이름 · 조리법 번역, 맛 프로필 · 태그 추정, 임베딩 생성, 기본 안주 페어링. **체크포인트 저장 → 중단 후 이어하기** | `data/enriched/*.json` |
| 4. load | `npm run etl:load` | `external_id` 기준 upsert. 사람이 검수한 값(`*_status = reviewed`)은 덮어쓰지 않음 | DB |

- 기계 번역 · AI 추정 값에는 출처 상태(`machine` / `reviewed`)를 남기고, 화면에 "AI 번역" 표시를 한다.
- TheCocktailDB 테스트 키(`1`)는 개발 · 교육용이다. 공개 배포 전에 이용 조건을 다시 확인한다.
- `data/raw`는 커밋하지 않는다 (용량 · 라이선스). 필요한 사람은 `etl:fetch`를 실행한다.

## 7. 로컬 AI 설계

### 7.1 실행 환경 (2026-11-17 확정)

| 머신 | 사양 | 역할 |
|---|---|---|
| **실행 데스크톱** | NVIDIA **RTX 4070 (VRAM 12 GB)** | 서비스 실행 + Ollama GPU 추론 + ETL 보강 배치 |
| 개발 노트북 | i7-1355U, Iris Xe, RAM 16 GB (GPU 추론 불가) | 코드 작성 · 문서 · 테스트. AI는 데스크톱 Ollama를 LAN으로 호출하거나 모의(mock) 사용 |

- AI 서버 주소는 `OLLAMA_BASE_URL` 하나로 바꾼다 (데스크톱 로컬 `http://127.0.0.1:11434` / 노트북에서 데스크톱 호출 시 `http://<데스크톱 IP>:11434`).
- Ollama를 LAN에 열 때는 데스크톱 방화벽에서 **개발 노트북 IP만** 허용한다 (인증 기능 없음).
- Ollama가 없는 환경을 위해 `AI_PROVIDER=mock` 모드를 둔다 (고정 응답, 테스트 · UI 개발용).

### 7.2 설계 원칙
1. **사전 계산 우선**: 번역 · 맛 프로필 · 임베딩 · 기본 페어링은 ETL에서 미리 만든다. 실시간 AI는 이미지 분석 · 재추천 등 꼭 필요한 곳만. (GPU라 실시간도 가능하지만, 같은 결과를 반복 생성하지 않기 위함)
2. **VRAM 12 GB 예산**: 채팅 · 비전 모델(~8 GB) + 임베딩 모델(~1.2 GB) + 컨텍스트 캐시가 동시에 올라가도록 맞춘다. 모델명은 환경변수로만 지정하고 코드에 하드코딩하지 않는다.
3. **구조화 출력**: Ollama `format`에 JSON Schema를 넘기고, 응답은 zod로 검증한다. 실패 시 1회 재시도 → 그래도 실패하면 규칙 기반 폴백(화면에 "AI 미사용 결과" 표시).
4. **비동기 작업**: 실시간 AI 요청은 작업(job)으로 만들어 큐(동시성 1)에 넣고, 클라이언트는 SSE로 진행 상태를 받는다.
5. **캐시**: `(작업 종류, 모델, 프롬프트 버전, 입력 해시)` 키로 결과를 `ai_cache`에 저장한다.
6. **프롬프트 버전 관리**: `apps/api/src/ai/prompts/<task>.v<N>.ts`. 프롬프트를 바꾸면 버전을 올린다.

### 7.3 모델 (기본값 후보, Phase 2 벤치마크 후 확정)

| 용도 | 환경변수 | 1순위 후보 | 비교 후보 | 비고 |
|---|---|---|---|---|
| 텍스트 + 비전 | `AI_CHAT_MODEL` | `gemma3:12b` (Q4, ~8 GB) | `qwen2.5vl:7b`, 벤치마크 시점의 최신 12B 이하 멀티모달 | 한 모델로 번역 · 분석 · 이미지 처리 |
| (대안) 텍스트 전용 | `AI_TEXT_MODEL` | — | `qwen3:14b` (사고 모드 끔) | 한국어 품질이 확연히 좋을 때만 분리 (VRAM 교체 비용 발생) |
| 임베딩 | `AI_EMBED_MODEL` | `bge-m3` | `multilingual-e5-large` | 다국어(한국어 포함), 1024차원 |

벤치마크 기준(Phase 2, T-0021): 한국어 번역 품질(샘플 30건 사람 평가), JSON 스키마 준수율, 이미지 분석 응답 시간, VRAM 사용량.

### 7.4 AI 작업 목록

| 작업 | 시점 | 입력 → 출력 | 저장 위치 |
|---|---|---|---|
| 이름 · 조리법 · 재료 설명 번역 | ETL | 영문 → 한국어 | `cocktails.*_ko`, `ingredients.*_ko` |
| 맛 프로필 · 태그 추정 | ETL | 레시피 → `{sweet, sour, bitter, strength, fizz…}` 0~5 + 태그(어휘 제한) | `cocktails.flavor`, `cocktail_tags` |
| 임베딩 | ETL, 레시피 · 글 작성 시 | 한국어 설명문 → 벡터 | `*.embedding` + 메모리 인덱스 |
| 안주 페어링 | ETL(기본 3개) / 사용자 "다시 추천" 시 | 칵테일 → 음식 3개 + 이유 | `food_pairings` |
| 이미지 분위기 분석 | **실시간 job** | 이미지(≤1024px로 축소) → 분위기 태그 · 설명 · 맛 목표 | `ai_cache` (이미지 해시) |
| 자연어 추천 ("상큼하고 약한") | 실시간 | 문장 → 임베딩 검색 (LLM 호출 없음) | — |

### 7.5 추천 점수 (초안)
```
score = 0.5 * 임베딩 유사도(분위기 설명 ↔ 칵테일 설명)
      + 0.3 * 태그 일치도(분위기 태그 ↔ 칵테일 태그)
      + 0.2 * 맛 프로필 거리(목표 ↔ 칵테일)
      (+ 내 바 보유 재료 가산점, 옵션)
```

## 8. 인증 · 보안

- 세션: 서버 `sessions` 테이블 + `httpOnly; SameSite=Lax; Secure(배포 시)` 쿠키. JWT 미사용.
- 비밀번호: argon2id. 최소 8자.
- CSRF: SameSite=Lax + 변경 요청(POST/PUT/PATCH/DELETE)에 `X-Requested-With` 헤더 요구.
- 권한: `policy.ts`에서만 판단. 역할 = `member` / `expert` / `moderator` / `admin`.
- 입력 검증: 모든 요청 바디 · 쿼리 zod 검증. 마크다운은 sanitize 후 렌더.
- 업로드: 이미지 MIME · 크기(≤5 MB) 검사, sharp로 재인코딩(메타데이터 제거), 파일명은 서버 생성.
- 전문가 인증 증빙 파일은 관리자만 열람, 승인/거절 후 90일 뒤 삭제.
- 요청 제한(rate limit): 로그인, 글쓰기, AI 작업 생성.
- 비밀값은 `.env`에만. `.env.example`만 커밋.

## 9. 성능 예산

| 항목 | 목표 |
|---|---|
| 도감 목록 API (필터 포함) | p95 < 200 ms |
| 상세 페이지 API | p95 < 150 ms |
| 첫 화면 JS (gzip) | < 250 KB |
| 저성능 모드 | `backdrop-filter` 0개, 무한 애니메이션 0개 |
| 이미지 분석 job (RTX 4070) | 목표 p95 < 15초, 진행 상태 표시 필수, 90초 초과 시 타임아웃 · 폴백 |

## 10. 환경 변수 (`.env.example` 예정)

```
DATABASE_URL=postgresql://koktelo:koktelo@localhost:5432/koktelo
SESSION_SECRET=change-me
API_PORT=4000
WEB_ORIGIN=http://localhost:3000
UPLOAD_DIR=./storage/uploads
AI_PROVIDER=ollama            # ollama | mock
OLLAMA_BASE_URL=http://127.0.0.1:11434
AI_CHAT_MODEL=gemma3:12b
AI_TEXT_MODEL=                # 비우면 AI_CHAT_MODEL 사용
AI_EMBED_MODEL=bge-m3
AI_CONCURRENCY=1
AI_TIMEOUT_MS=90000
```

## 11. 실행 · 개발 환경 (Phase 0에서 확정)

| 항목 | 실행 데스크톱 (RTX 4070) | 개발 노트북 |
|---|---|---|
| Node.js 24 | 설치 필요 여부 확인 | 설치됨 (v24.14.1) |
| PostgreSQL 17 (`pg_trgm` 포함) | 설치 | 설치 (또는 데스크톱 DB에 LAN 접속) |
| Ollama | 설치 + 모델 받기 | 불필요 (`AI_PROVIDER=mock` 또는 데스크톱 호출) |
| git | 저장소 clone/pull로 코드 동기화 | 작업 저장소 |

- 두 PC 간 코드 동기화는 **git 원격 저장소**(GitHub 비공개 저장소 권장)로 한다. 원격이 생기기 전까지는 이 노트북 저장소가 기준이다.
- Docker는 필수가 아니다. 원하면 Phase 0에서 `docker-compose.yml`(PostgreSQL)을 대안으로 제공한다.
