---
id: T-0002
title: 프론트엔드 골격 (React + Vite + TS)
kind: chore
owner: gpt
reviewer: claude
status: TODO
phase: Day 1
created: 2026-11-17
---

# T-0002 · 프론트엔드 골격 (React + Vite + TS)

## 목표
이후 모든 화면 작업이 올라갈 골격. 백엔드 OpenAPI에서 타입을 생성해 쓰는 흐름까지 갖춘다.

## 작업 범위 (수정 허용 경로)
- `frontend/**` — 단 `frontend/src/design-system/{tokens,theme,quality,glass}/`는 Claude 소유(T-0005)이므로 빈 폴더도 만들지 않는다

## 하지 말 것
- 디자인 토큰 · 색상 값 작성 (T-0005에서 Claude가 제공. 그 전까지는 스타일 없이 구조만)
- 실제 화면 기능 구현
- `backend/` 수정

## 완료 조건
- [ ] Vite + React 19 + TypeScript strict, 포트 3000
- [ ] `vite.config.ts` 프록시: `/api` → `http://localhost:8080` (쿠키 유지)
- [ ] React Router 7: `ARCHITECTURE.md`/`FEATURES.md §1`의 MVP 경로를 빈 페이지 컴포넌트로 등록 (후순위 경로 제외)
- [ ] TanStack Query 프로바이더, `src/app/` · `src/features/` · `src/shared/` 구조 (ARCHITECTURE.md §5)
- [ ] `npm run gen:api`: `openapi-typescript`로 `http://localhost:8080/v3/api-docs` → `src/shared/api/schema.d.ts`
- [ ] `src/shared/api/client.ts`: `openapi-fetch` 클라이언트 + CSRF 처리(`XSRF-TOKEN` 쿠키 → `X-XSRF-TOKEN` 헤더, `credentials: 'include'`) + ProblemDetail 오류 타입
- [ ] ESLint(+ react-hooks) · Prettier · Vitest, 스크립트 `dev` `build` `lint` `typecheck` `test` `format` `gen:api`
- [ ] Pretendard Variable 글꼴 로드 (DESIGN_SYSTEM.md §2)
- [ ] 백엔드 health를 호출해 표시하는 임시 홈 (T-0001 완료 전이면 오류 상태 표시가 정상)

## 검증 방법
- `cd frontend && npm install && npm run lint && npm run typecheck && npm test && npm run build` 통과
- `npm run dev` → `http://localhost:3000` 표시, 백엔드가 떠 있으면 health 표시
- 백엔드가 떠 있을 때 `npm run gen:api` 성공 (안 떠 있으면 "미실행"으로 보고)

## 참고
- ARCHITECTURE.md §4(프론트엔드) · §5, AGENTS.md §2 · §3

## 스레드
