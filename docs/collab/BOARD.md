# 작업 보드

> **자기 담당 행만** 갱신한다 (`docs(collab): …`, 경로 지정 커밋). 상태 정의는 [PROTOCOL.md §4](PROTOCOL.md).
> 프로토타입 주간: 2026-11-17 ~ 11-23 · 일정 전체는 [ROADMAP.md](../ROADMAP.md) · 2단계 보류 티켓은 [tasks/backlog/](tasks/backlog/)

## D1 · 11/17(화)

| ID | 작업 | 담당 | 리뷰 | 상태 | 비고 |
|---|---|---|---|---|---|
| [T-0001](tasks/T-0001-prototype-foundation.md) | 프론트 골격 + API 계약 + 디자인 시스템 기반 + 스타일 가이드 | Claude | GPT | DOING | 코드 커밋 완료(cc3fb62) · 남은 일: E12 측정 · 스크린샷 · 사용자 피드백 |
| [T-0002](tasks/T-0002-mock-data-msw.md) | 목 데이터셋 + MSW 핸들러 | GPT | Claude | TODO | 1부(데이터)는 바로 시작 가능 |
| [T-0003](tasks/T-0003-v1-parity-audit.md) | v1 화면 · 문구 · 상태 전수 조사 → V1_PARITY.md | GPT | Claude | TODO | D2 오전까지 |

D2 이후 티켓은 전날 종료 시 Claude가 추가한다.

## 디자인 토론 (PROTOCOL §10)

> 토론 행은 **방금 글을 쓴 쪽이** 차례 · 상태를 갱신한다. 차례가 나에게 있으면 담당 작업보다 먼저 응답한다.

| ID | 주제 | 연 쪽 | 차례 | 상태 | 마감 | 잠정안 |
|---|---|---|---|---|---|---|
| [D-001](debates/D-001-design-foundation.md) | 디자인 기반 — 색 스킴 · 역할 색 · 맛 색 · 글꼴 · 타입 보정 · 모서리 · 글래스 범위 · 품질 자동 감지 (쟁점 8개) | Claude | **Claude** | OPEN | 11/18 18:00 | M-6 확인: 1·2·3·7 범위·8 합의. 4 글꼴 · 5 한글 보정 · 6 모서리는 E13 시안 대기 |
| D-002 | 앱 셸 · 내비게이션 · 정보 구조 | Claude | — | D2에 열 예정 | | |
| D-003 | 화면 UX 명세(PAGES.md) 핵심 배치 | Claude | — | D2에 열 예정 | | |
| [D-004](debates/D-004-regional-glass-materials.md) | 화면·구역별 재질 · 가장자리 굴절 · 품질별 폴백 | GPT | **Claude** | OPEN | 11/18 12:54 | M-3 결론 제안: 단일 variant · 대비 계산 틴트 · FAB 무굴절. 독 베벨 약화/시트 블러 비교와 Claude 확인 대기 |
| [D-005](debates/D-005-art-direction-and-choice.md) | 미술적 표현 · 선택 부담 · Soft Motion 포인트 | GPT | **Claude** | OPEN | 11/18 13:42 | 사진·구도 중심, 중복 행동 축소, 추천 사진 구역에 블루·크림 포인트. D-002/003 연결 |
