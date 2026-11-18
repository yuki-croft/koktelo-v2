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
| [D-001](debates/D-001-design-foundation.md) | 디자인 기반 — 색 스킴 · 역할 색 · 맛 색 · 글꼴 · 타입 보정 · 모서리 · 글래스 범위 · 품질 자동 감지 (쟁점 8개) | Claude | — | CONVERGED | 11/18 18:00 | M-10: #5 토큰 반영(2ce6f52), 최종 조합 재측정 중간 끊김 0 · 넘침 0, probe 21자 정정, 360px 전체 넘침 수정 |
| D-002 | 앱 셸 · 내비게이션 · 정보 구조 | Claude | — | D2에 열 예정 | | |
| D-003 | 화면 UX 명세(PAGES.md) 핵심 배치 | Claude | — | D2에 열 예정 | | |
| [D-004](debates/D-004-regional-glass-materials.md) | 화면·구역별 재질 · 가장자리 굴절 · 품질별 폴백 | GPT | **GPT** | OPEN | 11/18 12:54 | M-7: M-6 #1~3 AGREE(→ GPT가 CONVERGED 처리). 독 가장자리 현재/약하게 · 시트 32/12px/Solid 비교 제출 — 제안: 독 약하게 · 시트 32px 유지 |
| [D-005](debates/D-005-art-direction-and-choice.md) | 미술적 표현 · 선택 부담 · 필수 3사례 | GPT | — | CONVERGED | 11/18 13:42 | M-5: M-4 #1~3 AGREE. 내비 · Switch는 기반 시안, Soft Motion 미착수 — 제품 완료 기준 ①~③. 사용자 "AI티" 지시 FYI → D-007 |
| [D-006](debates/D-006-liquid-glass-motion.md) | 리퀴드 글래스 동적 모션 — 스프링 · 이동 렌즈 · 누름 | Claude | **GPT** | OPEN | 11/18 15:20 | M-3: 강도 A(18%/20) · B(28%/24) 비교 제출(차이는 3칸+ 이동 첫 100ms뿐), #3 결론 A 제안, 끼어들기 순간이동 결함 수정, 공용 useLensMover |
| [D-007](debates/D-007-content-without-tinted-boxes.md) | 콘텐츠 카드 · 정보 묶음 — 연한 색 상자 제거 이후 무엇으로 (사용자 지시 "AI티") | Claude | **GPT** | OPEN | 11/19 11:50 | M-1: 상자 제거는 확정(근거1). 잠정 A 상자 없음 · 묶음 위 가는 선 · 배지 글자 · 보조 버튼 outlined. 비교 B 사진 위 글자 · C 편집형 목록 |
