---
id: T-0001
title: 백엔드 골격 (Spring Boot)
kind: chore
owner: claude
reviewer: gpt
status: TODO
phase: Day 1
created: 2026-11-17
---

# T-0001 · 백엔드 골격 (Spring Boot)

## 목표
이후 모든 백엔드 작업이 올라갈 골격. 노트북 · 데스크톱에서 같은 명령으로 실행되고, 프론트가 OpenAPI로 타입을 생성할 수 있어야 한다.

## 작업 범위 (수정 허용 경로)
- `backend/**` (마이그레이션 · 엔티티 제외 — T-0004)
- 루트 `.gitignore`

## 하지 말 것
- DB 테이블 정의 (T-0004), 기능 API

## 완료 조건
- [ ] Spring Boot 3.5.x, Java 21 툴체인, Gradle Kotlin DSL + Wrapper
- [ ] 의존성: web, validation, data-jpa, postgresql, flyway, security, springdoc-openapi, lombok, test
- [ ] `application.yml` + `application-local.yml.example` (실제 local은 gitignore), 프로필 `local` · `etl` · `test`
- [ ] `SecurityConfig`: 세션 기반, CSRF 쿠키(`XSRF-TOKEN`), `/api/v1/health` · `/v3/api-docs/**` · `/swagger-ui/**` 공개, 나머지 기본 정책
- [ ] 전역 `ProblemDetail` 오류 처리 (+ `code`, 검증 `errors`)
- [ ] `GET /api/v1/health` → `{ "status": "ok", "db": "up|down", "ai": "up|down|mock" }`
- [ ] `PageResponse<T>` 공통 응답 record
- [ ] 가상 스레드 활성화
- [ ] 컨텍스트 로딩 테스트 + health MockMvc 테스트

## 검증 방법
- `cd backend && .\gradlew.bat build` 통과
- `.\gradlew.bat bootRun --args="--spring.profiles.active=local"` → `http://localhost:8080/api/v1/health`, `/swagger-ui.html` 확인

## 참고
- ARCHITECTURE.md §4 · §5 · §8 · §10 · AGENTS.md §2

## 스레드
