# 로드맵 — 1주 스프린트

> 소유: Claude · 2026-11-17 개정 (ADR-012)
> 기간: **2026-11-17(화) ~ 11-23(월)**, 마감 **11-24(화)** 가정 · Day 7 18:00 기능 동결
> 만들지 않는 것: [FEATURES.md §0](FEATURES.md) 후순위 목록. 현재 상태는 [BOARD.md](collab/BOARD.md).

## 하루 리듬

| 시점 | 할 일 | 사용자 트리거 |
|---|---|---|
| 시작 | 양쪽 세션 시작 루틴 (HANDOFF → BOARD → 티켓) | Claude · GPT 각각에 **"콕텔로 동기화"** |
| 중간 · 끝 | 상대가 그날 커밋한 범위를 교차 리뷰, P0 · P1은 당일 수정 | **"콕텔로 리뷰"** |
| 종료 | 종료 루틴, HANDOFF 갱신, 데스크톱 반영 필요 시 "푸시 필요" 표시 | **"콕텔로 보고"** → 필요하면 사용자가 push |

## 일정

### Day 1 · 11/17(화) — 기반
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0001 | 백엔드 골격 (Spring Boot 3.5, Gradle, Security 기본, ProblemDetail, health, springdoc) | Claude | GPT |
| T-0002 | 프론트 골격 (Vite React TS, Router, Query, 프록시, `gen:api`, ESLint/Vitest) | GPT | Claude |
| T-0003 | v1 기능 · 엣지 케이스 전수 조사 → `docs/V1_PARITY.md` | GPT | Claude |
| T-0004 | DB 스키마 V1 (Flyway) + JPA 엔티티 + 시드(게시판 · 태그 · 관리자) | Claude | GPT |
| T-0005 | 디자인 토큰 생성 · Theme/Quality Provider · `<Glass>` | Claude | GPT |
| T-0006 | 설치: 노트북 PostgreSQL / 데스크톱 JDK · Node · PostgreSQL · Ollama · 모델 ([SETUP.md](SETUP.md)) | **사용자** | — |
| T-0007 | 설계 문서 검토 (P0 · P1만, 1시간 이내) | GPT | Claude |

### Day 2 · 11/18(수) — 데이터
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0010 | ETL fetch · normalize · load (AI 없이) | Claude | GPT |
| T-0011 | 계량 파서 `MeasureParser` + JUnit 테스트 50건 이상 | GPT | Claude |
| T-0012 | 칵테일 · 재료 · 메타 API (검색 · 필터 · 정렬 · 페이지) | Claude | GPT |
| T-0013 | M3 컴포넌트 1차 + 앱 셸 (내비게이션 바/레일, 상단 앱 바) | GPT | Claude |

### Day 3 · 11/19(목) — 로컬 AI · 인증
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0020 | AI 게이트웨이 (Ollama/mock, 구조화 출력, job 실행기, 캐시, 폴백) | Claude | GPT |
| T-0021 | 모델 벤치마크 — 데스크톱 실행(사용자) + 결과 평가(GPT) → 모델 확정 | 사용자 + GPT | Claude |
| T-0022 | enrich 파이프라인 (번역 · 맛 · 태그 · 임베딩 · 페어링) → **데스크톱 야간 실행** | Claude (+사용자 실행) | GPT |
| T-0023 | 인증 API (가입 · 로그인 · 로그아웃 · 내 정보 · 설정) | Claude | GPT |
| T-0024 | 홈 · 도감 목록 · 상세(공식 데이터) 화면 | GPT | Claude |

### Day 4 · 11/20(금) — v1 기능 완성
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0030 | 추천 API (재료 SQL · 텍스트 임베딩 · 이미지 job) | Claude | GPT |
| T-0031 | 즐겨찾기 · 내 바 · 리뷰(분리 평점) · 전문가 노트 · 페어링 API | Claude | GPT |
| T-0032 | 로그인/가입 · 추천 · 즐겨찾기 · 내 바 · 설정 화면 | GPT | Claude |
| T-0033 | 번역 · 태그 품질 검수 (enrich 결과 표본 전수) | GPT | Claude |

**Day 4 끝 점검**: `V1_PARITY.md` 항목 전부 동작.

### Day 5 · 11/21(토) — 커뮤니티
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0040 | 커뮤니티 API (게시판 · 글 · 댓글 · 좋아요) + `CommunityPolicy` + 레시피 → 도감 + 전문가 검증 | Claude | GPT |
| T-0041 | 전문가 신청 · 심사 · 게시글 숨김 API | Claude | GPT |
| T-0042 | 커뮤니티 화면 (홈 · 목록 · 상세 · 글쓰기 · 레시피 폼) | GPT | Claude |

### Day 6 · 11/22(일) — 도감 통합 · 디자인 완성
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0050 | 상세 페이지 커뮤니티 섹션 (분리 평점 · 리뷰 · 노트 · 페어링 · 관련 글) | GPT | Claude |
| T-0051 | 전문가 신청 · 관리자 화면 | GPT | Claude |
| T-0052 | Glass · 품질 모드 마감, (여유 시) 가장자리 굴절 | Claude | GPT |
| T-0053 | 통합 회귀 검토 — V1_PARITY · 권한표(FEATURES §2) 전수, 라이트/다크 × 3품질 | GPT | Claude |

### Day 7 · 11/23(월) — 통합 · 동결
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0060 | 데스크톱 통합 실행, 데모 데이터(전문가 · 일반 계정, 샘플 글 · 리뷰 · 커뮤니티 레시피) | Claude + 사용자 | GPT |
| T-0061 | 버그 수정 — P0 · P1 0건 목표, **18:00 기능 동결** | 둘 다 | 교차 |
| T-0062 | README 실행 방법 · 발표용 기능 요약 | Claude | GPT |

## 위험과 대응

| 위험 | 대응 |
|---|---|
| 데스크톱 설치 지연 → AI 작업 막힘 | 노트북은 `ai.provider=mock`으로 계속 개발. enrich는 데스크톱 준비되는 즉시 야간 실행 |
| enrich 품질 낮음 (한국어) | Day 3 벤치마크로 모델 교체, 이름은 수동 사전(인기 50개) 우선 적용 |
| 프론트 · 백 계약 불일치 | 백엔드 DTO 변경 시 Claude가 스레드에 FYI, GPT는 `npm run gen:api` 후 타입 오류로 확인 |
| 일정 초과 | 우선순위: v1 이식 > 커뮤니티 기본 > 도감 통합 > 디자인 효과. Day 5 끝에 남은 범위를 사용자와 재조정 |
