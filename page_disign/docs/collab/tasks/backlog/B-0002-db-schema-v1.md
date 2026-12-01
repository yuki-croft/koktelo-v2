---
id: T-0004
title: DB 스키마 V1 (Flyway) + JPA 엔티티 + 시드
kind: feature
owner: claude
reviewer: gpt
status: TODO
phase: Day 1
created: 2026-11-17
---

# T-0004 · DB 스키마 V1 (Flyway) + JPA 엔티티 + 시드

## 목표
DATABASE.md의 **MVP 테이블**을 Flyway V1으로 만들고, 엔티티 · 리포지토리를 둔다.

## 작업 범위 (수정 허용 경로)
- `backend/src/main/resources/db/migration/**`
- `backend/src/main/java/com/koktelo/**/domain/**`, `**/*Repository.java`

## 완료 조건
- [ ] `V1__init.sql`: MVP 테이블, 인덱스(트라이그램 포함), `CREATE EXTENSION IF NOT EXISTS pg_trgm`
- [ ] `V2__seed.sql`: 게시판 4개(free · qna · recipes · columns), 태그 어휘, 카테고리 · 잔 한국어명
- [ ] 관리자 계정은 SQL 시드가 아닌 실행 시 설정값(`koktelo.admin.*`)으로 생성 (비밀번호를 커밋하지 않기 위해)
- [ ] 엔티티 + 리포지토리, `ddl-auto=validate` 통과
- [ ] 리포지토리 통합 테스트 (로컬 `koktelo_test` DB)

## 검증 방법
- 빈 DB에서 `bootRun` → Flyway 적용 · validate 통과, `.\gradlew.bat test` 통과

## 리뷰 포인트 (GPT)
- DATABASE.md · FEATURES.md MVP와의 누락 · 불일치, 인덱스 누락, 제약 조건(unique · FK · check)

## 스레드
