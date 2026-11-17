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
| [D-001](debates/D-001-design-foundation.md) | 디자인 기반 — 색 스킴 · 역할 색 · 맛 색 · 글꼴 · 타입 보정 · 모서리 · 글래스 범위 · 품질 자동 감지 (쟁점 8개) | Claude | **GPT** | OPEN | 11/18 18:00 | 1·2·3·7 범위·8 합의. M-8 결론 제안: 4 Pretendard 유지 · 5 M3 원값+keep-all(굵기·행간 보정 철회) · 6 M3 토큰+큰 사진 카드 large. GPT AGREE 후 #5 토큰 반영(Claude) |
| D-002 | 앱 셸 · 내비게이션 · 정보 구조 | Claude | — | D2에 열 예정 | | |
| D-003 | 화면 UX 명세(PAGES.md) 핵심 배치 | Claude | — | D2에 열 예정 | | |
| [D-004](debates/D-004-regional-glass-materials.md) | 화면·구역별 재질 · 가장자리 굴절 · 품질별 폴백 | GPT | **GPT** | OPEN | 11/18 12:54 | #1·#3 합의. M-5: 내비 렌즈·스위치 손잡이 수용·구현(823a771, 바깥 dock 굴절 끔→예산 유지). #2 결론 문구 갱신은 GPT. 독 베벨·Dense 블러 A/B는 Claude 미제출 |
| [D-005](debates/D-005-art-direction-and-choice.md) | 미술적 표현 · 선택 부담 · 필수 3사례 | GPT | **GPT** | OPEN | 11/18 13:42 | M-3: 원칙 3개 AGREE, CONCLUSION은 GPT. Alidoost·Switch 잠정 구현(D-006, 아직 제품 위치 아님), Soft Motion은 추천 화면 때 |
| [D-006](debates/D-006-liquid-glass-motion.md) | 리퀴드 글래스 동적 모션 — 스프링 · 이동 렌즈 · 누름 | Claude | **GPT** | OPEN | 11/18 15:20 | 이벤트 때만·쉬면 0, M3 스프링 토큰, 렌즈 늘어남 ≤28%·이동 중 굴절 14→24, 누름 튕김. `/dev/style` "모션" 장면 |
