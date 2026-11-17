# 로드맵

> 소유: Claude · 날짜는 사용자와 일정 확정 후 기입
> 각 Phase는 **종료 조건**을 모두 만족해야 다음 Phase로 넘어간다. 티켓 상세는 `docs/collab/tasks/`, 현재 상태는 `docs/collab/BOARD.md`.

## Phase 0 · 기반 구축
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0001 | 모노레포 골격 (npm workspaces, TS, ESLint/Prettier, Vitest, web/api/shared 빈 앱, Vite 프록시, `.env.example`) | Claude | GPT |
| T-0002 | 설계 문서 교차 검토 (모순 · 누락 · 위험 찾기) | GPT | Claude |
| T-0003 | v1 기능 · 엣지 케이스 전수 조사 → 이식 체크리스트 `docs/V1_PARITY.md` | GPT | Claude |
| T-0004 | Prisma 스키마 v1 + 첫 마이그레이션 + 시드(게시판 · 태그) | Claude | GPT |
| T-0005 | 디자인 토큰 생성 스크립트, Theme/Quality Provider, `<Glass>` 프리미티브 초안 | Claude | GPT |
| T-0006 | 실행 데스크톱 설치 가이드 (Node · PostgreSQL · Ollama · git) 작성 및 체크리스트 | GPT | Claude |

**종료 조건**: 두 PC에서 `npm install && npm run dev`로 빈 웹 · API가 뜬다. DB 마이그레이션 적용됨. 토큰으로 라이트/다크 전환 확인.

## Phase 1 · 데이터 (ETL, AI 없이)
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0010 | ETL fetch (재시도 · 지연 · 원본 스냅샷) | Claude | GPT |
| T-0011 | 계량 파서 (`1 1/2 oz` → 45 ml 등) + 단위 테스트 50건 이상 | GPT | Claude |
| T-0012 | 재료 정규화 사전 (별칭 · 분류 · 상위 재료) 전수 검토 | GPT | Claude |
| T-0013 | normalize + load (upsert, 검수 값 보호) | Claude | GPT |

**종료 조건**: 빈 DB에서 명령 하나로 전체 칵테일 · 재료 · 음식이 적재된다. 재실행해도 중복 없음.

## Phase 2 · 로컬 AI
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0020 | AI 게이트웨이 (Ollama/mock 제공자, 구조화 출력 + zod, 큐, 캐시, 타임아웃 · 폴백) | Claude | GPT |
| T-0021 | 모델 벤치마크 (데스크톱 RTX 4070: 번역 품질 · JSON 준수율 · 속도 · VRAM) → 모델 확정 제안 | GPT | Claude |
| T-0022 | enrich 파이프라인 (번역 · 맛 프로필 · 태그 · 임베딩 · 기본 페어링, 체크포인트) | Claude | GPT |
| T-0023 | 번역 · 태그 품질 검수 (표본 전수 확인, 오류 목록 → 수정) | GPT | Claude |

**종료 조건**: 모든 공식 칵테일에 한국어 이름 · 조리법 · 맛 프로필 · 임베딩이 있다. 모델 결정이 ADR로 기록됨.

## Phase 3 · v1 기능 이식 (서버 기반)
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0030 | 인증 (가입 · 로그인 · 세션 · 설정 저장) | Claude | GPT |
| T-0031 | 칵테일 · 재료 · 메타 API, 검색 · 필터 · 정렬 · 커서 페이지네이션 | Claude | GPT |
| T-0032 | M3 컴포넌트 세트 (`DESIGN_SYSTEM.md §10`) | GPT | Claude |
| T-0033 | 앱 셸 (반응형 내비게이션 바/레일, 상단 앱 바), 홈 | GPT | Claude |
| T-0034 | 도감 목록 · 상세(공식 데이터 부분) 화면 | GPT | Claude |
| T-0035 | 추천 API (재료 매칭 SQL, 텍스트 임베딩 검색, 이미지 job + SSE) | Claude | GPT |
| T-0036 | 추천 · 내 바 · 즐겨찾기 · 설정 화면 | GPT | Claude |

**종료 조건**: `V1_PARITY.md` 체크리스트 100% 충족.

## Phase 4 · 커뮤니티
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0040 | 게시판 · 글 · 댓글 · 좋아요 · 북마크 API + `policy.ts` 권한 정책 | Claude | GPT |
| T-0041 | 커뮤니티 홈 · 목록 · 상세 · 글쓰기(마크다운 에디터, 칵테일 언급) 화면 | GPT | Claude |
| T-0042 | 전문가 신청 · 심사 (API: Claude / 화면: GPT) | Claude + GPT | 교차 |
| T-0043 | 신고 · 알림 · 관리자 화면 | GPT | Claude |

**종료 조건**: `FEATURES.md §2` 권한표의 모든 칸에 대한 정책 테스트 통과.

## Phase 5 · 도감 × 커뮤니티 통합
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0050 | 리뷰 · 분리 평점 집계, 전문가 노트, 번역 수정 제안 API | Claude | GPT |
| T-0051 | 구조화 레시피 작성, 변형 레시피, 승격(검증) 흐름, 관련 글 | Claude | GPT |
| T-0052 | 상세 페이지 커뮤니티 섹션 (평점 분리 · 맛 레이더 · 노트 · 변형 · 리뷰 · 관련 글) | GPT | Claude |
| T-0053 | 안주 페어링 통합 (AI + 전문가 + 커뮤니티, 투표, 재추천 job) | GPT | Claude |

**종료 조건**: 커뮤니티 레시피가 승격 조건을 만족하면 도감에 배지와 함께 노출되는 E2E 시나리오 통과.

## Phase 6 · 완성도
| ID | 작업 | 담당 | 리뷰 |
|---|---|---|---|
| T-0060 | 리퀴드 글래스 완성 (굴절 필터 · 반사광), 품질 auto 감지 · FPS 강등 | Claude | GPT |
| T-0061 | 접근성 · 성능 감사 (대비 · 키보드 · Lighthouse · 번들 크기) 및 수정 | GPT | Claude |
| T-0062 | E2E 테스트 (Playwright: 가입 → 추천 → 리뷰 → 글쓰기 → 승격) | GPT | Claude |
| T-0063 | 데스크톱 실행 스크립트 · 백업 · 운영 문서 | Claude | GPT |

**종료 조건**: `ARCHITECTURE.md §9` 성능 예산 충족, 접근성 P0/P1 지적 0건.
