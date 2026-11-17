# 아키텍처

> 소유: Claude · 변경 시 [DECISIONS.md](DECISIONS.md)에 기록
> 2026-11-17 개정: 백엔드를 **Spring Boot**로 확정 (과목 요구, ADR-011)

## 0. 현재 단계 — 프로토타입 (ADR-015 · 016)

이 문서는 **최종 목표 구조**를 설명한다. 이번 주(11/17~11/23)는 그중 `frontend/`만 만든다.

```
브라우저 ── frontend (React SPA :3000)
              ├─ features/*  → shared/api/client.ts → fetch("/api/v1/...")
              └─ (개발 · 데모) MSW 서비스 워커가 /api/v1/* 를 가로채 목 데이터로 응답
                               mocks/handlers/* · mocks/db.ts(메모리 DB + localStorage)
```
- 화면 코드는 MSW의 존재를 모른다. 2단계에서 `VITE_USE_MOCKS=false`로 바꾸고 Vite 프록시를 Spring(:8080)에 연결하면 끝나야 한다.
- 계약: `frontend/src/shared/api/types.ts` (Claude 소유). MSW 응답과 화면이 모두 이 타입을 따른다.
- 아래 §1~§11의 백엔드 · ETL · AI 내용은 2단계 설계로 유지한다.

## 1. 목표 / 비목표

**목표 (1주 MVP, 마감 2026-11-24 가정)**
1. v1의 모든 기능(홈, 도감, 상세, AI 이미지 추천, 재료 추천, 즐겨찾기, 계정)을 동등 이상으로 이식한다.
2. 외부 API 데이터를 **정제해 PostgreSQL에 저장**하고, 런타임에는 외부 API에 의존하지 않는다.
3. Gemini를 **로컬 AI(Ollama, RTX 4070)** 로 대체한다. AI는 서버에서만 호출한다.
4. **전문가/일반**을 구분하는 커뮤니티를 추가하고, 그 내용을 **도감에 통합**한다.
5. M3 기반 디자인 시스템에 라이트/다크 테마와 리퀴드/보통/저성능 품질 모드를 적용한다.

**비목표**: 모바일 앱, 실시간 채팅, 결제, 다국어, 클라우드 배포, 그리고 [ROADMAP.md](ROADMAP.md) "후순위" 목록.

## 2. v1 분석 요약

| 기능 | v1 구현 | v1 문제점 → v2 대응 |
|---|---|---|
| 홈 · 오늘의 칵테일 | `random.php` 호출 | DB에서 날짜 시드 고정 + "다른 칵테일" |
| 홈 · 인기 칵테일 | `'m'`으로 시작하는 칵테일 앞 8개 | 실제 지표 없음 → 즐겨찾기 · 리뷰 수 기반 |
| 도감 목록 | 알파벳 24회 병렬 호출 후 클라이언트 필터 | 서버 검색 · 필터 · 정렬 · 페이지네이션 |
| 상세 | 모달 + 필요 시 `lookup.php` 추가 호출 | `/cocktails/:slug` 독립 페이지 (목록 미리보기 패널은 유지) |
| 번역 | 버튼 누를 때마다 Gemini 호출 | ETL에서 미리 번역해 DB 저장 |
| AI 안주 추천 | Gemini → 영문 음식명 → MealDB 검색 | ETL에서 기본 3개 생성 · 저장, "다시 추천"만 실시간 |
| AI 이미지 추천 | Gemini가 재료명 제안 → `filter.php` | 재료명 불일치 시 0건 → 태그 어휘 제한 + 임베딩 유사도 |
| 재료 추천 | 재료별 `filter.php` 결과 겹침 수 정렬 | SQL 매칭률 (지금 가능 / 1개 부족) |
| 계정 | localStorage에 **평문 비밀번호** | Spring Security 세션 + BCrypt |
| AI 키 | `VITE_GEMINI_API_KEY` → **클라이언트 번들에 노출** | 서버 전용 로컬 AI, 키 불필요 |
| JSON 파싱 | 응답에서 정규식으로 `{...}` 추출 | Ollama 구조화 출력(JSON Schema) + Bean Validation |
| 테마 | 하드코딩 다크 | M3 토큰, 라이트/다크/시스템 |

## 3. 시스템 구성

```mermaid
flowchart LR
  subgraph Browser
    WEB[frontend<br/>React SPA :3000]
  end
  subgraph Desktop["실행 데스크톱 (RTX 4070)"]
    API[backend<br/>Spring Boot :8080]
    JOB[AI 작업 실행기<br/>동시성 1]
    VEC[(메모리 벡터 인덱스)]
    FS[(storage/<br/>업로드 이미지)]
    DB[(PostgreSQL 17)]
    OLL[Ollama<br/>GPU 추론 :11434]
  end
  ETL[ETL 실행<br/>Spring 프로필 etl]
  EXT[TheCocktailDB<br/>TheMealDB]

  WEB -- "/api (Vite 프록시 → 8080)" --> API
  API --> DB
  API --> JOB --> OLL
  API --> VEC
  API --> FS
  ETL -- "수집 시에만" --> EXT
  ETL --> OLL
  ETL --> DB
```

- 브라우저는 **자체 API만** 호출한다. 외부 API · AI 호출은 브라우저에서 금지.
- 외부 API는 **ETL 실행 시에만** 호출된다.
- 개발 중에는 Vite 프록시로 `/api` → `http://localhost:8080` 을 연결해 같은 출처로 세션 쿠키를 쓴다.

## 4. 기술 스택

### 백엔드 (`backend/`)
| 영역 | 선택 | 메모 |
|---|---|---|
| 언어 · 런타임 | **Java 21** (LTS) | 가상 스레드 사용 (`spring.threads.virtual.enabled=true`) — AI 호출 같은 블로킹 I/O에 유리 |
| 프레임워크 | **Spring Boot 3.5.x** | 1주 스프린트에서 자료 · 라이브러리 호환이 가장 안정적인 3.x 최신. start.spring.io에서 3.5가 없으면 4.0.x로 대체하고 ADR에 기록 |
| 빌드 | **Gradle (Kotlin DSL) + Wrapper** | Gradle 별도 설치 불필요, 툴체인 Java 21 |
| 웹 | Spring Web MVC + Bean Validation | |
| 데이터 | Spring Data JPA (Hibernate 6) + PostgreSQL 드라이버 | 복잡한 검색 · 집계는 네이티브 SQL / `JdbcClient` |
| 마이그레이션 | **Flyway** (`db/migration/V*__*.sql`) | JPA `ddl-auto=validate` |
| 보안 | Spring Security — 세션(JSESSIONID) + BCrypt + CSRF 쿠키 | |
| API 문서 | springdoc-openapi (`/v3/api-docs`, `/swagger-ui.html`) | **프론트 타입 생성의 원천** |
| HTTP 클라이언트 | Spring `RestClient` | Ollama · ETL 수집 |
| 이미지 | Thumbnailator | 업로드 리사이즈, AI 입력 축소 |
| 엔티티 보일러플레이트 | Lombok (엔티티 한정) | DTO는 `record` |
| 테스트 | JUnit 5 + Spring Boot Test + MockMvc | 테스트 DB는 로컬 PostgreSQL `koktelo_test` (Docker 없음) |

### 프론트엔드 (`frontend/`)
| 영역 | 선택 | 메모 |
|---|---|---|
| 언어 | TypeScript strict | |
| 프레임워크 | React 19 + Vite + React Router 7 | v1과 같은 계열 |
| API 계약 | **openapi-typescript + openapi-fetch** | `npm run gen:api`가 백엔드 `/v3/api-docs`에서 `src/shared/api/schema.d.ts` 생성 (ADR-011) |
| 서버 상태 | TanStack Query | |
| 폼 | react-hook-form + zod | |
| 스타일 | CSS Modules + M3 토큰(CSS 변수) | |
| 아이콘 | lucide-react | |
| 마크다운 | react-markdown + rehype-sanitize | 게시글 렌더링, XSS 방지 |
| 테스트 · 품질 | Vitest, ESLint, Prettier | |

### 공통
- PostgreSQL 17 (`pg_trgm` — 한글 부분 일치 검색)
- Ollama (RTX 4070, VRAM 12 GB)

## 5. 저장소 구조

```
/
├─ AGENTS.md · CLAUDE.md · README.md
├─ backend/                         # Spring Boot (Gradle)
│  ├─ build.gradle.kts · settings.gradle.kts · gradlew(.bat)
│  └─ src/
│     ├─ main/java/com/koktelo/
│     │  ├─ KokteloApplication.java
│     │  ├─ common/       # config(Security·Web·Async), error(ProblemDetail), web(PageResponse), util
│     │  ├─ auth/         # 가입 · 로그인 · 세션 사용자
│     │  ├─ user/         # 사용자 · 설정(테마 · 품질) · 즐겨찾기 · 내 바
│     │  ├─ catalog/      # 칵테일 · 재료 · 카테고리 · 잔 · 태그 · 메타
│     │  ├─ review/       # 리뷰(분리 평점) · 전문가 노트
│     │  ├─ pairing/      # 안주 페어링
│     │  ├─ recommend/    # 재료 · 텍스트 · 이미지 추천
│     │  ├─ community/    # 게시판 · 글 · 댓글 · 좋아요 · 레시피
│     │  ├─ expert/       # 전문가 신청 · 심사 · 프로필
│     │  ├─ media/        # 업로드
│     │  ├─ ai/           # OllamaClient · AiGateway · prompts · AiJobService · VectorIndex
│     │  └─ etl/          # EtlRunner(profile=etl) · fetch · normalize(MeasureParser 등) · enrich · load
│     ├─ main/resources/  # application.yml · application-local.yml(gitignore) · db/migration/
│     └─ test/java/com/koktelo/
├─ frontend/                        # React SPA (npm)
│  └─ src/
│     ├─ app/             # 라우터, 프로바이더(Query · Theme · Quality · Auth)
│     ├─ design-system/   # tokens · theme · quality · glass (Claude) / components (GPT)
│     ├─ features/        # cocktails · recommend · community · experts · me · admin · auth
│     └─ shared/          # api/(schema.d.ts 생성물 + client.ts), 공용 훅 · 유틸
├─ docs/                            # 설계 문서, collab/(소통)
├─ legacy/koktelo-v1/               # v1 원본 (읽기 전용)
├─ data/                            # (gitignore) ETL 스냅샷
└─ storage/                         # (gitignore) 업로드 파일
```

### 백엔드 계층 규칙
- 패키지는 **기능별**, 각 기능 안에 `XxxController` → `XxxService` → `XxxRepository` + `dto/`(record) + `domain/`(엔티티).
- 컨트롤러는 DTO만 받고 반환한다. 엔티티를 응답으로 내보내지 않는다.
- 세부 권한 판단은 기능별 `XxxPolicy` 빈에서만 한다 (예: `CommunityPolicy.checkCanWrite(user, board)`). URL 단위의 거친 제어(로그인 필요 등)만 `SecurityConfig`에 둔다.
- 오류 응답은 **RFC 9457 ProblemDetail** + 확장 필드 `code` (예: `POST_NOT_FOUND`). 검증 오류는 `errors: [{field, message}]`.

## 6. 데이터 파이프라인 (ETL)

실행: `./gradlew bootRun --args="--spring.profiles.active=etl --etl.stages=fetch,normalize,enrich,load"`
각 단계는 독립 실행 · 재실행(멱등) 가능해야 한다.

| 단계 | 하는 일 | 산출물 |
|---|---|---|
| 1. fetch | 칵테일(알파벳 전수 + lookup), 재료 · 카테고리 · 잔 · 알코올 목록, MealDB 음식 수집. 요청 간 지연 + 재시도 | `data/raw/*.json` |
| 2. normalize | 공백 · 대소문자 정리, 재료 별칭 통합, 계량 파싱(`1 1/2 oz` → 45 ml), 재료 분류 · 상위 재료 | `data/normalized/*.json` |
| 3. enrich | 로컬 AI: 한국어 이름 · 조리법 번역, 맛 프로필 · 태그, 임베딩, 기본 안주 페어링 3개. **항목별 체크포인트 → 중단 후 이어하기** | `data/enriched/*.json` |
| 4. load | `external_id` 기준 upsert. 사람이 검수한 값(`*_status = reviewed`)은 덮어쓰지 않음 | DB |

- 기계 번역 · AI 추정 값에는 `machine` / `reviewed` 상태를 남기고 화면에 "AI 번역" 표시.
- TheCocktailDB 테스트 키(`1`)는 개발 · 교육용이다.
- `data/`는 커밋하지 않는다. 대신 **enrich 결과 스냅샷**은 데스크톱에서 만든 뒤 노트북으로 옮길 수 있게 `etl.stages=load`만 따로 실행 가능해야 한다.

## 7. 로컬 AI 설계

### 7.1 실행 환경
| 머신 | 사양 | 역할 |
|---|---|---|
| **실행 데스크톱** | NVIDIA RTX 4070 (VRAM 12 GB) | 서비스 실행 + Ollama GPU 추론 + ETL enrich 배치 |
| 개발 노트북 | i7-1355U, Iris Xe, RAM 16 GB | 코드 작성 · 테스트. AI는 `ai.provider=mock` 또는 데스크톱 Ollama 호출 |

- AI 서버 주소는 `ai.ollama.base-url` 하나로 바꾼다.
- Ollama를 LAN에 열 때는 데스크톱 방화벽에서 **개발 노트북 IP만** 허용한다 (Ollama에는 인증이 없음).
- `ai.provider=mock`: 고정 응답을 돌려주는 구현. 노트북 개발 · 테스트용.

### 7.2 설계 원칙
1. **사전 계산 우선**: 번역 · 맛 프로필 · 임베딩 · 기본 페어링은 ETL에서 만든다. 실시간 AI는 이미지 분석 · 페어링 재추천 · 레시피 등록 시 임베딩만.
2. **VRAM 12 GB 예산**: 채팅 · 비전 모델(~8 GB) + 임베딩 모델(~1.2 GB) + 컨텍스트가 동시에 올라가도록 맞춘다. 모델명은 설정값으로만.
3. **구조화 출력**: Ollama `format`에 JSON Schema를 넘기고 응답을 DTO로 역직렬화 + Bean Validation. 실패 시 1회 재시도 → 그래도 실패하면 규칙 기반 폴백("AI 미사용 결과" 표시).
4. **비동기 작업**: 이미지 분석 · 재추천은 작업(job)으로 만들어 단일 스레드 실행기에 넣는다. 클라이언트는 `GET /api/v1/ai/jobs/{id}`를 1초 간격으로 폴링한다 (MVP. SSE는 후순위).
5. **캐시**: `(작업, 모델, 프롬프트 버전, 입력 해시)` → `ai_cache` 테이블.
6. **프롬프트 버전 관리**: `ai/prompts/` 아래 작업별 클래스에 `VERSION` 상수. 프롬프트를 바꾸면 버전을 올린다.

### 7.3 모델 (Day 3 벤치마크로 확정)
| 용도 | 설정 키 | 1순위 | 비교 후보 |
|---|---|---|---|
| 텍스트 + 비전 | `ai.chat-model` | `gemma3:12b` | `qwen2.5vl:7b`, 벤치마크 시점 최신 12B 이하 멀티모달 |
| 임베딩 | `ai.embed-model` | `bge-m3` (1024차원, 다국어) | `multilingual-e5-large` |

기준: 한국어 번역 품질(표본 20건), JSON 스키마 준수율, 이미지 분석 응답 시간, VRAM 사용량.

### 7.4 AI 작업 목록
| 작업 | 시점 | 저장 위치 |
|---|---|---|
| 이름 · 조리법 · 재료명 번역 | ETL | `cocktails.*_ko`, `ingredients.name_ko` |
| 맛 프로필 · 태그 추정 | ETL | `cocktails.flavor`, `cocktail_tags` |
| 임베딩 | ETL, 커뮤니티 레시피 등록 시 | `cocktails.embedding` + 메모리 인덱스 |
| 기본 안주 페어링 3개 | ETL | `food_pairings` |
| 안주 다시 추천 | 실시간 job | `food_pairings` (source=ai) |
| 이미지 분위기 분석 | 실시간 job | `ai_cache` (이미지 해시) |
| 자연어 추천 ("상큼하고 약한") | 실시간 (임베딩만, LLM 없음) | — |

### 7.5 추천 점수 (초안)
```
score = 0.5 * 임베딩 유사도(분위기 설명 ↔ 칵테일 설명)
      + 0.3 * 태그 일치도
      + 0.2 * 맛 프로필 근접도
      (+ 내 바 보유 재료 가산점)
```

## 8. 인증 · 보안

- Spring Security 세션 인증. 로그인은 JSON `POST /api/v1/auth/login` → `SecurityContext`를 세션에 저장. MVP는 서버 메모리 세션(재시작 시 재로그인), 후순위로 `spring-session-jdbc`.
- 비밀번호: BCrypt (`DelegatingPasswordEncoder`), 최소 8자.
- CSRF: `CookieCsrfTokenRepository` — `XSRF-TOKEN` 쿠키를 프론트가 읽어 `X-XSRF-TOKEN` 헤더로 전송.
- 역할: `ROLE_MEMBER`, `ROLE_EXPERT`, `ROLE_MODERATOR`, `ROLE_ADMIN`.
- 입력 검증: 모든 요청 DTO에 Bean Validation. 마크다운은 프론트에서 sanitize 후 렌더, 서버는 길이 제한.
- 업로드: 이미지 MIME · 크기(≤5 MB) 검사, Thumbnailator로 재인코딩(메타데이터 제거), 파일명은 서버 생성 UUID.
- 비밀값은 `application-local.yml` / 환경변수에만. 커밋하지 않는다.

## 9. 성능 예산

| 항목 | 목표 |
|---|---|
| 도감 목록 API (필터 포함) | p95 < 200 ms |
| 상세 API | p95 < 150 ms |
| 첫 화면 JS (gzip) | < 250 KB |
| 저성능 모드 | `backdrop-filter` 0개, 무한 애니메이션 0개 |
| 이미지 분석 job (RTX 4070) | p95 < 15초, 진행 상태 표시, 90초 초과 시 타임아웃 · 폴백 |

## 10. 설정 (`backend/src/main/resources/application.yml` + `application-local.yml`)

```yaml
server.port: 8080
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/koktelo
    username: koktelo
    password: ${DB_PASSWORD:koktelo}
  jpa.hibernate.ddl-auto: validate
  threads.virtual.enabled: true
koktelo:
  web-origin: http://localhost:3000
  upload-dir: ./storage/uploads
ai:
  provider: ollama            # ollama | mock
  ollama.base-url: http://127.0.0.1:11434
  chat-model: gemma3:12b
  embed-model: bge-m3
  timeout: 90s
```

## 11. 실행 · 개발 환경

설치 절차는 [SETUP.md](SETUP.md). 요약:

| 항목 | 개발 노트북 | 실행 데스크톱 (RTX 4070) |
|---|---|---|
| JDK 21 | 설치됨 (단 `JAVA_HOME`이 JDK 17 → 21로 변경 권장) | 설치 |
| Node.js 24 | 설치됨 | 설치 |
| PostgreSQL 17 | 설치 필요 | 설치 |
| Ollama + 모델 | 불필요 (mock) | 설치 + `gemma3:12b`, `bge-m3` 받기 |
| 코드 동기화 | 사용자가 GitHub에 직접 업로드 (ADR-014) | GitHub에서 clone/pull |
