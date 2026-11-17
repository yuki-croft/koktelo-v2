---
id: T-0002
title: 설계 문서 교차 검토
kind: review
owner: gpt
reviewer: claude
status: TODO
phase: 0
branch: (없음 — 리뷰 파일을 main의 docs/collab/reviews/에 커밋)
created: 2026-11-17
---

# T-0002 · 설계 문서 교차 검토

## 목표
코드를 쓰기 전에 설계의 모순 · 누락 · 위험을 찾는다. 이 단계에서 잡는 오류가 가장 싸다.

## 작업 범위 (수정 허용 경로)
- 쓰기: `docs/collab/reviews/R-0001-T-0002.md`, 이 티켓의 스레드
- 읽기: `AGENTS.md`, `docs/*.md`, `docs/collab/PROTOCOL.md`, `legacy/koktelo-v1/**`
- 설계 문서 자체는 **수정하지 않는다** (지적만. 반영은 Claude)

## 확인할 것
1. 문서 간 불일치 — 예: FEATURES의 API · 화면이 요구하는 데이터가 DATABASE에 있는가? 권한표와 정책 설명이 일치하는가?
2. 누락 — v1에 있던 기능이 v2 설계에서 빠졌는가? 커뮤니티 · 전문가 흐름에 빠진 상태 · 예외(탈퇴, 삭제, 역할 해제, 중복 신청 등)가 있는가?
3. 위험 — 보안(업로드, 마크다운, 세션, 권한 우회), 성능(N+1, 인덱스), 로컬 AI(VRAM 12 GB, 타임아웃, 폴백)
4. 소통 프로토콜 — 실제로 따라 하기 어려운 절차, 모호한 규칙
5. 과한 설계 — 학기 프로젝트 범위에서 빼거나 미뤄도 되는 것 (근거와 함께)

## 완료 조건
- [ ] `templates/REVIEW.md` 형식의 R-0001 작성 (지적마다 심각도 · 문서:절 · 근거 · 제안)
- [ ] 스레드에 REPORT
- [ ] BOARD.md 상태를 REVIEW로 변경

## 스레드
