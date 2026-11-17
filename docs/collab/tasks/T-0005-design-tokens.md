---
id: T-0005
title: 디자인 토큰 · Theme/Quality Provider · Glass 프리미티브
kind: feature
owner: claude
reviewer: gpt
status: TODO
phase: Day 1
created: 2026-11-17
---

# T-0005 · 디자인 토큰 · Theme/Quality Provider · Glass 프리미티브

## 목표
GPT가 Day 2부터 컴포넌트를 만들 수 있도록 토큰과 테마 · 품질 전환 기반을 먼저 제공한다.

## 작업 범위 (수정 허용 경로)
- `frontend/src/design-system/{tokens,theme,quality,glass}/**`
- `frontend/scripts/generate-tokens.*` (토큰 생성 스크립트)
- `frontend/index.html`의 테마 · 품질 초기화 인라인 스크립트 부분 (GPT에게 사전 통보 후)

## 완료 조건
- [ ] 시드 `#FF791B` → M3 라이트/다크 색 역할 CSS 변수 생성 (`npm run tokens`)
- [ ] 타입 스케일 · 모양 · 고도 · 모션 · 상태 레이어 토큰, `--kt-*` 확장 색
- [ ] `ThemeProvider`(system/light/dark), `QualityProvider`(auto/liquid/standard/lite + 감지 규칙), 깜빡임 방지 인라인 스크립트
- [ ] `<Glass variant="bar|fab|sheet|chip|hero">` — 3개 품질 단계 스타일 (굴절은 후순위)
- [ ] 토큰 미리보기 페이지 `/dev/tokens` (개발 모드에서만)

## 검증 방법
- `/dev/tokens`에서 라이트/다크 × 3품질 전환 확인, `npm run lint && npm run typecheck`

## 스레드
