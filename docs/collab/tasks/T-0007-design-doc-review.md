---
id: T-0007
title: 설계 문서 검토 (P0 · P1만, 1시간 이내)
kind: review
owner: gpt
reviewer: claude
status: TODO
phase: Day 1
created: 2026-11-17
---

# T-0007 · 설계 문서 검토 (P0 · P1만, 1시간 이내)

## 목표
코드가 쌓이기 전에 **치명적인** 설계 오류만 빠르게 잡는다. 1주 일정이므로 사소한 지적(P2 · P3)은 적지 않는다.

## 작업 범위 (수정 허용 경로)
- 쓰기: `docs/collab/reviews/R-0001-T-0007.md`, 이 티켓의 스레드, BOARD.md의 이 행
- 읽기: `AGENTS.md`, `docs/*.md`, `docs/collab/PROTOCOL.md`, `legacy/koktelo-v1/**`
- 설계 문서는 **수정하지 않는다** (지적만. 반영은 Claude)

## 확인할 것 (P0 · P1 기준)
1. 문서 간 불일치 — FEATURES의 MVP 화면 · API가 요구하는 데이터가 DATABASE의 MVP 테이블에 있는가? 권한표(FEATURES §2)와 정책 설명이 맞는가?
2. MVP 누락 — v1 기능 중 v2 MVP에서 빠진 것 (T-0003과 겹치면 T-0003에서 다룬다)
3. 위험 — 보안(세션 · CSRF · 업로드 · 마크다운 · 권한 우회), 동시 작업 프로토콜(ADR-013)이 실제로 충돌을 막는가
4. 일정 — ROADMAP의 일별 분배에서 명백히 불가능한 날

## 완료 조건
- [ ] `templates/REVIEW.md` 형식의 R-0001 (지적마다 심각도 · 문서:절 · 근거 · 제안)
- [ ] 스레드에 REPORT, BOARD 이 행을 REVIEW로

## 스레드
