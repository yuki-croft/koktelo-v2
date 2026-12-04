# 1-Pager 012 — 관리자 3단계: 운영팀 문의 관리

- 작성일: 2026-12-04
- 상태: 진행(사용자 "빌드 끝났어", 관리자 3단계, 2026-12-04)
- 근거: 계약 `/admin/support/tickets` · `/:id` · `/:id/comments` · `PATCH /:id`, ticket_states · ai_states · comment_sources, PENDING_2(재개방) · PENDING_3(기간 기준), `Support.tsx`(`SupportPage admin` · `TicketDetail admin` · 운영 폼 maxLength 3000), V7

## 1. 범위

| 경로 | 권한 | 응답 |
|---|---|---|
| `GET /admin/support/tickets?state&from&to&page&size` | ADMIN | 전체 사용자 `Page<TicketSummary>`, 최신순 |
| `GET /admin/support/tickets/:id` | ADMIN | `Ticket`(작성자와 관계없이) |
| `POST /admin/support/tickets/:id/comments` `{ body }` | ADMIN | 201 `{ id }`. `source=staff` 댓글 + 작성자 알림 |
| `PATCH /admin/support/tickets/:id` `{ state }` | ADMIN | 204 |

## 2. 선택지

### A. 기간(from · to) 기준 — 계약 PENDING_3

| | A1. 한국 시간 날짜, 양 끝 포함 | A2. UTC 날짜 | A3. 시각(ISO-8601) 그대로 |
|---|---|---|---|
| 화면 | `<input type="date">`가 보내는 `YYYY-MM-DD`와 운영자가 보는 날짜가 같다. | 오전 9시 이전 문의가 전날로 잡힌다. | 화면이 날짜만 보내므로 맞지 않는다. |
| 경계 | `from 00:00 KST` 이상, `to 다음 날 00:00 KST` 미만(반열린 구간이라 하루 끝 시각을 다룰 필요 없음) | 같음(UTC) | - |

**선택: A1.** `common/web/KstDateRange`로 만들어 4단계 통계에서도 같은 기준을 쓴다(계약 stats_rules "통계와 근거 문의는 같은 기간 기준"). 한쪽만 있으면 그쪽만 제한하고, 시작일이 종료일보다 늦으면 400 `DATE_RANGE_INVALID`.

### B. 처리 상태 전이 — 계약 PENDING_2

| | B1. 세 상태 사이 자유 이동(재개방 허용) | B2. open → in_progress → resolved 한 방향 |
|---|---|---|
| 운영 | 해결 처리 뒤 사용자가 다시 물어도 같은 문의를 열 수 있다. 화면도 셀렉트로 아무 상태나 고른다. | 잘못 누르면 되돌릴 수 없다. |

**선택: B1.** 운영팀 답변이 상태를 자동으로 바꾸지는 않는다(답변과 상태는 화면에서도 따로 저장).

## 3. 규칙

- **운영팀 답변:** 앞뒤 공백 제거 1~3000자(화면과 같음). 댓글 저장과 작성자 알림(type=`ticket_reply`, "문의 답변", "운영팀이 '<제목 앞 40자>' 문의에 답변했어요.", `/support/<id>`)을 한 트랜잭션으로 한다. 관리자가 자기 문의에 답하면 알림은 생략한다.
- **AI 상태와 독립:** 운영팀 답변 · 상태 변경은 `aiReplyState`를 건드리지 않는다(계약 ai_states).
- **없는 문의:** 404 `TICKET_NOT_FOUND`.

## 4. 검증

- MockMvc: 일반 사용자 403, 목록 필터(state · 날짜 형식 · 잘못된 state 400), 상세 모양, 답변 201 · 검증(빈 값 · 3001자), 상태 204 · 검증, 시작일 > 종료일 400
- 단위: KST 날짜 → 구간 변환(양 끝 포함), 답변 알림(본인 문의면 생략), 없는 문의 404
- 로컬 PostgreSQL SQL 확인: 상태 · 기간 필터(null 포함) 조합, 운영팀 댓글 저장(CHECK: staff_id 필수)
- DB 통합(`KOKTELO_IT_DB_URL`이 있을 때만): 문의 → 운영팀 답변 → 작성자 상세에 staff 댓글 · 알림 → 해결 → 재개방
