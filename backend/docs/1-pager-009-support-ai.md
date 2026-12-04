# 1-Pager 009 — 고객 지원 문의 · EXAONE 자동 답변

- 작성일: 2026-12-04
- 상태: 진행(사용자 "키는 이미 준비되어 있어", 2026-12-04)
- 근거: 계약 PRIVATE_SUPPORT_AND_AI(ai_worker_rules · polling · privacy), `frontend-feature-plan.md` §4, `Support.tsx`, V7 `support_tickets` · `ticket_comments`(`uk_ticket_comments_one_ai`) · `notifications`
- EXAONE API: K-EXAONE 2.5, `POST https://api.exaone.ai/v1/chat/completions`(OpenAI 호환), `Authorization: Bearer`, 모델 `k-exaone_v2.5`. 최종 답은 `choices[0].message.content`, 추론 과정은 `reasoning_content`로 따로 온다(docs.exaone.ai, 2026-12-04 확인).
- 패키지: `com.koktelo.helpdesk`(테스트 공용 도구 패키지 `com.koktelo.support`와 이름이 겹치지 않게).
- 범위 밖: 관리자 문의 목록 · 상세 · 운영팀 답변 · 상태 변경, 민원 통계는 관리자 단계에서 만든다.

## 1. 범위

| 경로 | 권한 | 응답 |
|---|---|---|
| `GET /support/tickets?page&size` | JWT | 본인 문의 `Page<TicketSummary>`, 최신순 |
| `POST /support/tickets` `{ title, body }` | JWT | 201 `{ id }`. 저장 뒤 자동 답변 작업 시작 |
| `GET /support/tickets/:id` | 작성자 | `Ticket`(본문 · 작성자 · 상태 · `aiReplyState` · 답변 목록, 답변은 오래된 순) |

- 남의 문의 · 없는 문의는 404 `TICKET_NOT_FOUND`다(존재 여부를 숨긴다, 알림과 같은 원칙).
- 자동 답변이 저장되면 작성자에게 알림(type=`ticket_reply`, "문의 답변", `/support/<id>`)을 남긴다.

## 2. 선택지

### A. 자동 답변을 언제 · 어떻게 만드나

| | A1. 요청 안에서 동기 호출 | A2. 커밋 후 비동기 + 주기 점검 | A3. 주기 점검만(폴링 작업자) |
|---|---|---|---|
| 접수 응답 | EXAONE 응답(수십 초)까지 기다린다. 실패하면 접수까지 흔들린다. | 바로 201 | 바로 201 |
| 답변 지연 | 없음 | 거의 없음 | 점검 주기만큼 늦다 |
| 서버 재시작 · 실패 | 요청이 끊기면 끝 | 점검 작업이 남은 문의를 다시 집는다 | 같음 |
| 계약 | "접수 성공 기준은 DB 저장"과 어긋난다 | 맞음 | 맞음 |

**선택: A2.** 문의 저장 트랜잭션이 커밋된 뒤(`@TransactionalEventListener(AFTER_COMMIT)`) 전용 스레드 풀에서 호출한다. 1분마다 도는 점검 작업이 중단 · 실패한 문의를 다시 시도한다.

### B. 같은 문의를 두 번 처리하지 않기

| | B1. DB에서 "임대(lease)" 선점 | B2. 메모리 잠금 |
|---|---|---|
| 서버 여러 대 | 안전 | 인스턴스마다 따로라 중복 가능 |

**선택: B1.** `UPDATE … SET ai_attempts = ai_attempts + 1, ai_updated_at = now WHERE id AND ai_reply_state = 'pending' AND ai_attempts < 최대 AND (ai_updated_at IS NULL OR ai_updated_at < now - 임대시간)`이 1건을 바꾼 쪽만 호출한다. 그래도 겹치면 DB 부분 유니크 인덱스(`uk_ticket_comments_one_ai`)가 AI 댓글을 한 건으로 막는다(`ON CONFLICT DO NOTHING`).

## 3. 규칙

- **입력:** 제목 앞뒤 공백 제거 1~120자, 본문 앞뒤 공백 제거 1~5000자(화면 · DB와 같음).
- **시도 횟수:** 최대 3회, 임대 2분. 3회 모두 실패하거나 키가 없으면 `failed`로 바꾼다(화면은 "자동 답변 지연" 안내, 폴링 중단). 마지막 시도 중 서버가 죽어 `pending`으로 남은 문의도 점검 작업이 `failed`로 정리한다.
- **저장:** AI 댓글 저장 · `complete` 변경 · 알림을 한 트랜잭션으로 한다(계약). EXAONE 호출은 트랜잭션 밖에서 한다(DB 연결을 수십 초 잡지 않기 위해).
- **답변 내용:** `content`만 저장한다(추론 과정은 버림). 빈 답은 실패로 본다. 10000자를 넘으면 자른다(DB CHECK).
- **프롬프트:** 시스템 메시지로 역할(콕텔로 고객 지원, 한국어, 짧고 정중하게, 개인정보 요구 금지, 운영팀 확답 대신 "운영팀이 확인 후 안내")을 고정하고, 사용자 메시지에 제목 · 본문만 넣는다.
- **보안 · 로그:** 키는 환경변수 `EXAONE_API_KEY`로만 받고 설정 객체 `toString`에서 감춘다. 로그에는 문의 ID · 시도 횟수 · HTTP 상태 · 소요 시간만 남기고 문의 본문 · 답변은 남기지 않는다.
- **시간 제한:** 연결 5초, 응답 90초. → 2026-12-04 변경: 응답 180초 · 임대 5분 · `reasoning_effort: low`(90초 안에 답이 오지 않아 3회 모두 실패한 기록에 따른 수정, 1-Pager 014 §3).

## 4. 검증

- MockMvc: 비로그인 401, 201 `{ id }`, 제목 · 본문 검증 400, 목록 · 상세 모양, 404
- 단위:
  - 서비스: 접수 시 이벤트 발행, 남의 문의 404
  - 작업자: 선점 실패 시 호출 안 함, 성공 → 저장, 실패 → 시도 남으면 `pending` 유지 · 마지막이면 `failed`, 키 없음 → `failed`
  - EXAONE 응답 파싱: `content` 추출, 빈 답 · 형식 오류는 실패
- 로컬 PostgreSQL SQL 확인: 선점 두 번 → 두 번째 0건, AI 댓글 두 번 → 1건, 시도 소진 정리
- 실제 EXAONE 호출은 PC에서 문의를 접수해 확인한다(이 작업 공간은 외부 API에 연결할 수 없음).
