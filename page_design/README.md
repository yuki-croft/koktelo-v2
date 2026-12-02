# Koktelo v2 (콕텔로)

AI 기반 칵테일 **도감 · 추천 · 커뮤니티** 웹 서비스.
v1(웹프론트엔드실습 프로젝트: React SPA + 외부 API + Gemini)을 **Spring Boot + React 풀스택 서비스**로 발전시키는 프로젝트다.

## v1 → v2 핵심 변화

| 영역 | v1 | v2 |
|---|---|---|
| 구조 | 프론트엔드만 (React SPA) | `backend/` Spring Boot 3.5 · Java 21 + `frontend/` React 19 · TypeScript |
| 데이터 | 브라우저가 TheCocktailDB / TheMealDB를 실시간 호출 | ETL로 정제해 PostgreSQL에 저장, 자체 API로 제공 |
| AI | Gemini API (키가 브라우저 번들에 노출) | 로컬 AI(Ollama, RTX 4070), 서버에서만 호출, 결과는 DB에 저장 |
| 인증 | localStorage에 평문 비밀번호 | Spring Security 세션 + BCrypt |
| 커뮤니티 | 없음 | 게시판 · Q&A · 레시피 공유 · 전문가 칼럼, **전문가 / 일반** 구분 |
| 도감 | 공식 레시피만 | 공식 + 전문가 노트 + 커뮤니티 레시피 · 분리 평점 통합 |
| 디자인 | 다크 단일 테마 | M3 토큰 기반, 라이트/다크 × 리퀴드/보통/저성능 |

## 팀

| 구성원 | 역할 |
|---|---|
| 사용자 | 프로덕트 오너(PO). 요구사항 · 우선순위 · 최종 결정, GitHub 업로드 |
| Claude | 수석 개발자. 아키텍처 · 규칙 · 방향성, 백엔드 핵심 기능, 디자인 토큰, 최종 검증 |
| GPT (Codex) | 개발자. 프론트엔드 화면 · 세부 구현, 코드 오류 검토 · 수정, 대규모 검토 |

## 문서 지도

| 문서 | 내용 |
|---|---|
| [AGENTS.md](AGENTS.md) | **공동 개발 규칙 · 경로 소유 · Git 규칙** — 모든 에이전트 필독 |
| [docs/ROADMAP.md](docs/ROADMAP.md) | **1주 스프린트 일정** (11/17 ~ 11/23) |
| [docs/SETUP.md](docs/SETUP.md) | 설치 가이드 (노트북 · 데스크톱) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 시스템 구조, 기술 스택, ETL, 로컬 AI |
| [docs/DATABASE.md](docs/DATABASE.md) | DB 스키마 설계 |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | M3 토큰, 테마, 품질 모드, 리퀴드 글래스 규칙 |
| [docs/FEATURES.md](docs/FEATURES.md) | MVP 범위, 사이트맵, 권한, 커뮤니티 정책, API 목록 |
| [docs/DECISIONS.md](docs/DECISIONS.md) | 설계 결정 기록(ADR) |
| [docs/collab/PROTOCOL.md](docs/collab/PROTOCOL.md) | **Claude ↔ GPT 소통 수단 · 규칙** |
| [docs/collab/BOARD.md](docs/collab/BOARD.md) | 작업 보드 |
| [docs/collab/HANDOFF.md](docs/collab/HANDOFF.md) | 바통 (현재 상태 · 다음 할 일) |
| [legacy/koktelo-v1/](legacy/koktelo-v1/) | v1 원본 소스 (참고용, 수정 금지) |

## 현재 상태

설계 확정, **Day 1 착수**. 진행 상황은 [BOARD](docs/collab/BOARD.md).
