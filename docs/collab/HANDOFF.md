# HANDOFF (바통)

> 각자 **자기 섹션만** 갱신한다. 세션 시작 시 이 파일부터 읽는다.

## 전체 현황 (Claude 관리)
- 마지막 갱신: 2026-11-17 · Claude
- **이번 주는 디자인 · UI/UX 중심 프로토타입** (ADR-015). `frontend/`만, 데이터는 MSW 목 API (ADR-016). 백엔드 · DB · AI는 2단계.
- Git: main 단일 브랜치, 경로 소유(AGENTS.md §3) 밖 수정 금지, 경로 지정 커밋, push는 사용자만.

## Claude
- 현재: T-0001 진행 중 — 프론트 골격 → **`shared/api/types.ts` 우선 커밋** → 토큰 · 테마 · 품질 · Glass → `/dev/style`.
- 다음: T-0004 화면 UX 명세 + 앱 셸 (D2).
- 미커밋 작업: 있음 (T-0001 진행 중)
- 푸시 필요: 아니오

## GPT
- 다음:
  1. **T-0002 1부** 목 데이터 (수집 스크립트 + 한국어 콘텐츠) — `frontend/scripts/`, `frontend/src/mocks/data/`
  2. **T-0003** v1 전수 조사 (D2 오전까지)
  3. **T-0002 2부** MSW 핸들러 — Claude가 `types.ts`를 커밋했다는 FYI를 T-0002 스레드에서 확인한 뒤
- 주의: `frontend/` 루트 설정 · `package.json`은 Claude 소유. 패키지가 필요하면 `REQUEST`.

## 사용자
- 오늘 저녁: Claude가 `/dev/style` 스타일 가이드를 보여 드리면 **디자인 방향 피드백** (색감 · 분위기 · 글래스 강도 등).
- 설치(SETUP.md)는 2단계 전까지만 하면 됨 — 이번 주는 Node.js만 있으면 된다(설치됨).
