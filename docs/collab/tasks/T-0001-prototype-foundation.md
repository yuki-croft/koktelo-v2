---
id: T-0001
title: 프론트 골격 + API 계약 타입 + 디자인 시스템 기반 + 스타일 가이드
kind: feature
owner: claude
reviewer: gpt
status: DOING
phase: D1
created: 2026-11-17
---

# T-0001 · 프론트 골격 + API 계약 타입 + 디자인 시스템 기반 + 스타일 가이드

## 목표
이번 주 모든 화면 작업의 바닥. GPT가 목 데이터 · 컴포넌트를 바로 얹을 수 있게 하고, 사용자가 D1 저녁에 디자인 방향을 볼 수 있게 한다.

## 작업 범위 (수정 허용 경로)
- `frontend/` 루트 설정 파일, `frontend/src/main.tsx`, `frontend/src/app/**`
- `frontend/src/shared/api/**`
- `frontend/src/design-system/{tokens,theme,quality,glass,motion}/**`
- `frontend/src/features/dev/style/**` (스타일 가이드 — 이후 GPT가 컴포넌트 예시를 추가할 수 있음)
- `frontend/src/mocks/browser.ts` · `frontend/src/mocks/handlers/index.ts`(빈 배열) · `frontend/public/mockServiceWorker.js` — MSW 연결만. 이후 `mocks/**`는 GPT 소유

## 완료 조건
- [ ] Vite + React 19 + TS strict, React Router, TanStack Query, ESLint · Prettier · Vitest, 포트 3000
- [ ] **`shared/api/types.ts` 먼저 커밋** — FEATURES §8 MVP 엔드포인트의 요청 · 응답 타입 (GPT의 T-0002가 의존)
- [ ] `shared/api/client.ts` — fetch 래퍼, ProblemDetail 오류, 페이지 응답 타입
- [ ] MSW 연결: `VITE_USE_MOCKS`(기본 true)일 때 서비스 워커 시작 후 앱 렌더
- [ ] 토큰: 시드 `#FF791B` → M3 라이트/다크 색 역할, 타입 스케일, 모양, 고도, 모션, 상태 레이어, `--kt-*`
- [ ] `ThemeProvider` · `QualityProvider` + `index.html` 깜빡임 방지 스크립트
- [ ] `<Glass>` 프리미티브 (bar · fab · sheet · chip · hero), liquid/standard/lite
- [ ] `/dev/style` 스타일 가이드: 색 역할, 타이포, 모양, 고도, 글래스 5종을 사진 배경 위에서, 테마 · 품질 전환 컨트롤
- [ ] FEATURES §1 MVP 경로를 빈 페이지로 라우터에 등록

## 검증 방법
- `npm run lint && npm run typecheck && npm test && npm run build`
- `npm run dev` → `/dev/style`에서 라이트/다크 × 3품질 화면 확인 (스크린샷 첨부)

## 스레드
