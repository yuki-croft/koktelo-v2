---
id: T-0001
title: 모노레포 골격 구축
kind: chore
owner: claude
reviewer: gpt
status: TODO
phase: 0
branch: claude/T-0001-monorepo-scaffold
created: 2026-11-17
---

# T-0001 · 모노레포 골격 구축

## 목표
이후 모든 작업이 올라갈 빈 골격을 만든다. 두 PC(개발 노트북 · 실행 데스크톱)에서 같은 명령으로 실행되어야 한다.

## 작업 범위 (수정 허용 경로)
- 루트: `package.json`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc`, `.env.example`, `.gitignore`
- `apps/web/**`, `apps/api/**`(Prisma 제외), `packages/shared/**`

## 하지 말 것
- DB 스키마 작성 (T-0004), 디자인 토큰 (T-0005), 기능 구현

## 완료 조건
- [ ] npm workspaces: `apps/web`, `apps/api`, `packages/shared`
- [ ] TS strict 공통 설정, ESLint + Prettier, Vitest
- [ ] 루트 스크립트: `dev`(web+api 동시), `build`, `lint`, `typecheck`, `test`, `format`
- [ ] `apps/api`: Fastify + zod 타입 프로바이더, `GET /api/v1/health` → `{ status: "ok" }`, 에러 응답 형식 플러그인
- [ ] `apps/web`: React 19 + Vite + Router + TanStack Query, `/api` 프록시 → 4000, health 호출 확인 화면
- [ ] `packages/shared`: health 응답 zod 스키마를 web · api가 함께 사용
- [ ] `.env.example` (ARCHITECTURE.md §10)
- [ ] 루트 README에 실행 방법 추가

## 검증 방법
- `npm install` → `npm run lint && npm run typecheck && npm test` 통과
- `npm run dev` → 브라우저 `http://localhost:3000`에서 API health 표시

## 참고
- ARCHITECTURE.md §4, §5, §10 · AGENTS.md §2

## 스레드
