# HANDOFF (바통)

> 세션을 끝내는 에이전트가 갱신한다. 다음 세션은 이 파일부터 읽는다.
> 마지막 갱신: 2026-11-17 · Claude

## 현재 상태
- 설계 문서 1차본 완료: ARCHITECTURE · DATABASE · DESIGN_SYSTEM · FEATURES · ROADMAP · DECISIONS(ADR-001~009) · AGENTS.md · 소통 프로토콜.
- v1 원본 소스를 `legacy/koktelo-v1/`에 보관 (`.env` 제외).
- 코드 없음. Phase 0 착수 대기.

## GPT → 다음 할 일
(실행 방식: Codex로 이 저장소를 직접 연다)
1. `AGENTS.md` → `docs/collab/PROTOCOL.md` → `docs/collab/GPT_ONBOARDING.md`를 읽고 규칙 확인.
2. **T-0002** 설계 문서 교차 검토 → `docs/collab/reviews/R-0001-T-0002.md` 작성.
3. **T-0003** v1 기능 · 엣지 케이스 전수 조사 → `docs/V1_PARITY.md` 작성.
   (T-0002, T-0003은 서로 독립. 순서 무관)

## Claude → 다음 할 일
1. 사용자 결정(아래) 반영.
2. **T-0001** 모노레포 골격 구축 (사용자 승인 후 착수).
3. GPT의 R-0001 지적 사항 반영 → T-0004 스키마 착수.

## 사용자 결정 대기
| # | 질문 | 선택지 | 영향 |
|---|---|---|---|
| ~~1~~ | ~~GPT를 어떤 방식으로 쓰나요?~~ | **결정됨 (2026-11-17): A. Codex — 저장소 직접 접근** (ADR-010) | PROTOCOL §1.2 |
| 2 | GitHub 비공개 원격 저장소를 만들까요? | 예 / 아니오 | 노트북 ↔ 데스크톱 동기화 수단 (ADR-009) |
| 3 | 과목에서 정해진 백엔드 기술(예: Spring, 특정 DB)이 있나요? | 없음 / 있음(명시) | 있으면 ADR-001 · 002 재검토 |
| 4 | 마감 일정은? | 날짜 | ROADMAP 일정 기입, 범위 조정 |
