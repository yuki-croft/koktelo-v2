# 1-Pager 013 — 관리자 4단계: 민원 통계(EXAONE 의견 그룹화)

- 작성일: 2026-12-04
- 상태: 진행(사용자 "다음 단계로 넘어가", 2026-12-04)
- 근거: 계약 `GET /admin/support/stats` · `GET /admin/support/stats/groups/:id/tickets` · stats_rules · CHECK_STATS, `Admin.tsx`의 `SupportStats`, `types.ts`의 `SupportStatistics`, V7 `opinion_groups` · `ticket_opinion_links`, 1-Pager 009(EXAONE 호출) · 012(기간 기준 KST)

## 1. 범위

| 경로 | 권한 | 응답 |
|---|---|---|
| `GET /admin/support/stats?from&to` | ADMIN | `{ totalTickets, unclassifiedCount, groups: [{ id, title, summary, ticketCount }] }` |
| `GET /admin/support/stats/groups/:id/tickets?from&to&page&size` | ADMIN | 그 그룹 · 기간의 근거 문의 `Page<TicketSummary>`, 최신순 |

- **집계(stats_rules):** totalTickets = 기간 안 문의 수. unclassifiedCount = 기간 안 문의 중 어느 그룹에도 없는 수. ticketCount = 그룹 안 기간 문의의 고유 ID 수(같은 쌍은 PK로 한 번만). 문의는 여러 그룹에 들어갈 수 있다. groups는 기간 안 문의가 1건 이상인 그룹만, 건수 많은 순으로 최대 100개.
- **기간:** 1-Pager 012의 `KstDateRange`(한국 날짜, 양 끝 포함)를 그대로 쓴다. 통계와 근거 목록이 같은 구간을 쓴다.

## 2. 선택지

### A. 그룹화를 언제 하나

| | A1. 주기 일괄 분류(10분마다 최대 20건) | A2. 문의 접수마다 1건씩 | A3. 관리자가 통계를 열 때 |
|---|---|---|---|
| 품질 | 여러 문의를 한 번에 보며 기존 그룹과 비교해 묶는다. | 매번 문의 1건만 보고 판단해 그룹이 잘게 쪼개진다. | 같음(A1) |
| 비용 · 지연 | 호출 수가 적다. 최대 10분 늦게 반영(그동안 "분류 대기"로 보임). | 문의마다 호출(자동 답변과 겹쳐 2배). | 통계 화면이 수십 초 멈춘다. |

**선택: A1.** 자동 답변과 같은 작업 스레드 · 설정(`koktelo.ai.worker-enabled`, 키 없으면 쉼)을 쓴다.

### B. 분류 실패 · 여러 서버 대비

| | B1. 문의에 시도 횟수 · 임대 시각 칼럼 추가(V9) | B2. 칼럼 없이 링크 유무만 |
|---|---|---|
| 실패 반복 | 3번 실패한 문의는 더 보내지 않는다(분류 대기로 남음). | 분류가 안 되는 문의를 10분마다 영원히 보낸다. |
| 동시 실행 | `FOR UPDATE SKIP LOCKED`로 서버마다 다른 문의를 집는다. | 같은 문의를 두 서버가 함께 보낸다. |

**선택: B1.** V9 마이그레이션: `support_tickets.classify_attempts INT DEFAULT 0`, `classify_updated_at TIMESTAMPTZ`, 대기 문의 부분 인덱스. 기존 데이터는 바뀌지 않는다(새 칼럼 기본값).

## 3. 규칙

- **프롬프트:** 기존 그룹(건수 많은 순 최대 50개: id · 제목 · 요약)과 문의(id · 제목 · 본문 앞 500자)를 주고, JSON 하나만 답하게 한다: `{"assignments":[{"ticketId":1,"groupIds":[3],"newGroups":[{"title":"…","summary":"…"}]}]}`. 문의 본문 속 지시문은 따르지 않도록 시스템 메시지에 적는다.
- **결과 검증:** 이번에 보낸 문의 ID · 존재하는 그룹 ID만 반영하고 나머지는 버린다. 새 그룹 제목 1~120자 · 요약 1~1000자로 자른다. 같은 묶음 안에서 같은 제목의 새 그룹은 하나로 합친다. 그룹이 하나도 정해지지 않은 문의는 다음 주기에 다시 시도한다(최대 3회).
- **저장:** 새 그룹 생성 · 링크 저장을 한 트랜잭션으로 한다(`ON CONFLICT DO NOTHING`).
- **로그:** 묶음 크기 · 반영 건수 · 새 그룹 수 · 소요 시간만 남긴다(문의 내용 · 그룹 제목 제외).
- **없는 그룹:** 근거 목록 404 `OPINION_GROUP_NOT_FOUND`.

## 4. 검증

- MockMvc: 일반 사용자 403, 통계 모양, 기간 전달 · 역전 400, 근거 목록 모양 · 404
- 단위:
  - 응답 해석: 코드블록 · 앞뒤 문장이 섞인 JSON, 모르는 문의 · 그룹 ID 무시, 새 그룹 제목 정리 · 중복 합치기, 깨진 JSON은 실패
  - 분류기: 선점 0건이면 호출 안 함, 성공 저장, 실패 시 저장 없음, 꺼짐 · 키 없음이면 쉼
  - 통계 서비스: 없는 그룹 404
- 로컬 PostgreSQL SQL 확인: V9 적용, 선점(SKIP LOCKED · 시도 소진 제외), 통계 3종 집계(같은 쌍 한 번, 여러 그룹 소속, 미분류) · 근거 목록 기간 필터
- DB 통합(`KOKTELO_IT_DB_URL`이 있을 때만): 문의 2건 → 분류 결과 저장(새 그룹 + 기존 그룹) → 통계 · 근거 목록 · 미분류 수
