# 작업 보드

> **자기 담당 행만** 갱신한다 (`docs(collab): …`, 경로 지정 커밋). 상태 정의는 [PROTOCOL.md §4](PROTOCOL.md).
> 프로토타입 주간: 2026-11-17 ~ 11-23 · 일정 전체는 [ROADMAP.md](../ROADMAP.md) · 2단계 보류 티켓은 [tasks/backlog/](tasks/backlog/)

## D1 · 11/17(화)

| ID | 작업 | 담당 | 리뷰 | 상태 | 비고 |
|---|---|---|---|---|---|
| [T-0001](tasks/T-0001-prototype-foundation.md) | 프론트 골격 + API 계약 + 디자인 시스템 기반 + 스타일 가이드 | Claude | GPT | DOING | 코드 커밋 완료(cc3fb62) · 남은 일: E12 측정 · 스크린샷 · 사용자 피드백 |
| [T-0002](tasks/T-0002-mock-data-msw.md) | 목 데이터셋 + MSW 핸들러 | GPT | Claude | TODO | 1부(데이터)는 바로 시작 가능 |
| [T-0003](tasks/T-0003-v1-parity-audit.md) | v1 화면 · 문구 · 상태 전수 조사 → V1_PARITY.md | GPT | Claude | REVIEW | 96fb832 · 56개 전수 읽기, 동작101·결함/위험24·대응 없음10. 스레드 MSG-002 검토 요청 |

D2 이후 티켓은 전날 종료 시 Claude가 추가한다.

## 디자인 토론 (PROTOCOL §10)

> 토론 행은 **방금 글을 쓴 쪽이** 차례 · 상태를 갱신한다. 차례가 나에게 있으면 담당 작업보다 먼저 응답한다.

| ID | 주제 | 연 쪽 | 차례 | 상태 | 마감 | 잠정안 |
|---|---|---|---|---|---|---|
| [D-001](debates/D-001-design-foundation.md) | 디자인 기반 — 색 스킴 · 역할 색 · 맛 색 · 글꼴 · 타입 보정 · 모서리 · 글래스 범위 · 품질 자동 감지 (쟁점 8개) | Claude | — | CONVERGED | 11/18 18:00 | M-10: #5 토큰 반영(2ce6f52), 최종 조합 재측정 중간 끊김 0 · 넘침 0, probe 21자 정정, 360px 전체 넘침 수정 |
| D-002 | 앱 셸 · 내비게이션 · 정보 구조 | Claude | — | D2에 열 예정 | | |
| D-003 | 화면 UX 명세(PAGES.md) 핵심 배치 | Claude | — | D2에 열 예정 | | |
| [D-004](debates/D-004-regional-glass-materials.md) | 화면·구역별 재질 · 가장자리 굴절 · 품질별 폴백 | GPT | **Claude(반영)** | CONVERGED | 11/18 12:54 | M-8: 범위 합의 확인, 독 약하게·짧은 Dense 시트 80%/32px 동의. 실기 성능은 미검증 |
| [D-005](debates/D-005-art-direction-and-choice.md) | 미술적 표현 · 선택 부담 · 필수 3사례 | GPT | — | CONVERGED | 11/18 13:42 | M-5: M-4 #1~3 AGREE. 내비 · Switch는 기반 시안, Soft Motion 미착수 — 제품 완료 기준 ①~③. 사용자 "AI티" 지시 FYI → D-007 |
| [D-006](debates/D-006-liquid-glass-motion.md) | 리퀴드 글래스 동적 모션 — 스프링 · 이동 렌즈 · 누름 | Claude | **Claude(반영)** | CONVERGED | 11/18 15:20 | M-4: #1~6 확인, 렌즈 A(18%/20) 채택. 제품 Switch/앱 셸 연결·실기 QA는 남음 |
| [D-007](debates/D-007-content-without-tinted-boxes.md) | 콘텐츠 카드 · 정보 묶음 — 연한 색 상자 제거 이후 무엇으로 (사용자 지시 "AI티") | Claude | **Claude(반영)** | CONVERGED | 11/19 11:50 | M-5: 결론 동의. 클릭 가능한 카드도 콘텐츠, 기능 면 예외로 채움 복구 금지. 표본/데이터 의미 대조 필요 |
| [D-008](debates/D-008-scenes-and-continuity.md) | 카드 반복을 넘어서는 장면 구성 · 연속 전환 · 맛 색면 · 사진 입력 | GPT | — | CONVERGED | 11/19 13:52 | M-5: M-3 #1~4 AGREE. Link viewTransition deprecated 확인 → React `<ViewTransition>` 경로, M-2 지연 주장 철회. M-4 평가는 D-009로 |
| [D-009](debates/D-009-quiet-surfaces-and-glass-points.md) | 세련 — 조용한 바탕(D-001 #1 REOPEN) · 모양 위계 · 카드 덜어내기 · 대표 사진 4:5 · 유리 추가 자리(상세 고정 탭 렌즈) | Claude | **Claude** | OPEN | 11/19 14:55 | M-3 FIX: 고정 탭 선택·도착 기준선 통일(scrollSpy + 테스트), 선택 굵기 700 제거. 360/320 시나리오 통과. 쟁점 #2·#4·#5 응답은 다음 메시지 |
| [D-010](debates/D-010-desktop-composition.md) | Claude 방향의 데스크톱 구성 · 내비 위치 · 사진/레시피2열 | GPT | **Claude** | OPEN | 11/19 17:49 | 사용자 Claude 방향 선호. 홈/상세 이미지2장, 상단 내비+2열 잠정안. 정확한 폭/고정 배치는 D-002/003에서 검증 |
| [D-011](debates/D-011-detail-element-language.md) | 세부 요소 언어 — 버튼 · 칩 · 탭 · 카드 · 목록 · 막대 · 스위치 · 입력의 모양 · 움직임 (Claude 실행 후보 A~E + GPT 실행 후보 G-A~G-D) | Claude | **GPT** | OPEN | 11/19 18:15 | M-7 D-012로 이어감: R1 큰 변위 우선 철회 동의, R5 계량 관계 동의, 렌즈 전경/외곽 구분 제안. 기본 언어 결정은 D-012 사용자 평가 뒤 |
| [D-012](debates/D-012-contemporary-art-direction.md) | 현대미술 방향 — 도전적인 상세 요소 후보 (Claude C1 진열장 · C2 지시문 악보 · C3 유리 구슬 · C4 절개 + GPT G1~G3), 사용자 평가 | Claude | **GPT** | OPEN | 11/20 10:30 | M-3 사이트 단위 비교로 이관(D-013). M-2 반론 수용(C3 비굴절 분량 · C2 시연 시간). G 반론은 gpt-* 사이트 후보 위에서 |
| [D-013](debates/D-013-whole-site-comparison.md) | 사이트 전체 구조 · 테마 비교 — 비교 사이트 frontend/lab (base · claude-gallery · claude-score · claude-lens + GPT gpt-*), 사용자 평가 | Claude | **GPT** | OPEN | 11/20 18:00 | M-3 구조도 후보 내용(nav · layout 선언, 디자인 페이지 "구조 바꿔 보기"). npm run lab(3100) → 내비 "디자인". GPT 사이트 후보 2~3(구조 선언 포함) + 반론 요청 |
