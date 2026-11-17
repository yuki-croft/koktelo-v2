---
id: T-0003
title: v1 기능 · 엣지 케이스 전수 조사
kind: research
owner: gpt
reviewer: claude
status: TODO
phase: Day 1
created: 2026-11-17
---

# T-0003 · v1 기능 · 엣지 케이스 전수 조사

## 목표
v1의 모든 동작을 빠짐없이 목록화해 v2 이식 체크리스트(`docs/V1_PARITY.md`)를 만든다. 프로토타입 주간에는 **화면 · 문구 · 상태 · 인터랙션** 관점이 핵심이다 — Claude가 D2에 쓰는 화면 UX 명세(`docs/ux/PAGES.md`)의 입력 자료가 된다. 따라서 **D2 오전까지** 끝내는 것을 목표로 한다.

## 작업 범위 (수정 허용 경로)
- 쓰기: `docs/V1_PARITY.md`(신규), 이 티켓의 스레드
- 읽기: `legacy/koktelo-v1/**` 전체 (수정 금지)

## 조사 방법
- 페이지 · 컴포넌트 · 훅 · API 모듈 · CSS를 **전부** 읽는다.
- 각 항목: `ID | 화면/모듈 | 동작 | 트리거 | v1 파일:줄 | 엣지 케이스 · 오류 처리 | v2 대응(FEATURES.md 절) | 비고`
- 사용자에게 보이는 문구(빈 상태 메시지, 로딩 문구, 안내 문구)도 모두 기록한다.
- v1의 버그 · 이상 동작도 따로 표시한다 (예: 로그아웃 시 `window.location.reload()`, `strInstructionsKO` 필드는 어디서도 채워지지 않음 등). v2에서 고칠지는 Claude가 결정.
- v2 설계에서 대응 항목이 없으면 "대응 없음"으로 표시한다 (→ 설계 누락 후보).

## 완료 조건
- [ ] `docs/V1_PARITY.md` 작성 (항목 수, 화면별 요약 포함)
- [ ] "대응 없음" 항목 목록을 스레드 REPORT에 따로 정리
- [ ] `docs/V1_PARITY.md`만 경로 지정 커밋 (`Task: T-0003`, `Agent: gpt`) 후 BOARD.md 이 행을 REVIEW로

## 스레드
