# 1-Pager 014 — 고객 지원 개편: AI 채팅 상담 + 운영팀 연결

- 작성일: 2026-12-04
- 상태: 진행(사용자 선택 "채팅 상담 + 운영팀 연결", 프론트도 함께 수정, 2026-12-04)
- 배경: 문의 1건에 AI 답변 1건, 완성 후 한 번에 받는 구조라 대화 느낌이 없다. 실제로 K-EXAONE 2.5가 답을 다 만드는 데 90초를 넘겨 자동 답변이 3번 모두 실패했다(bootrun.log 2026-12-04 14:47~14:53). 공식 문서상 K-EXAONE 2.5는 항상 추론하고 `reasoning_effort` 기본값이 `max`이며, `stream: true`면 SSE로 `delta.reasoning_content`(추론) · `delta.content`(답)가 차례로 오고 `data: [DONE]`으로 끝난다(docs.exaone.ai, 2026-12-04 확인).
- 근거: 계약 PRIVATE_SUPPORT_AND_AI, `frontend-feature-plan.md` §4, 1-Pager 009 · 012 · 013

## 1. 범위

| 경로 | 권한 | 응답 |
|---|---|---|
| `GET /support/chats?page&size` | JWT | 내 상담 `Page<ChatSummary>`(메시지가 있는 것만, 최근 대화순) |
| `POST /support/chats` | JWT | 201 `{ id }`(빈 상담) |
| `GET /support/chats/:id` | 작성자 | `Chat`(메시지 오래된 순, 연결된 문의 ID) |
| `POST /support/chats/:id/messages` `{ content }` | 작성자 | `text/event-stream`: `thinking` → `delta`(여러 번) → `done` 또는 `error` |
| `POST /support/chats/:id/escalate` | 작성자 | 201 `{ ticketId }`. 대화 내용을 담은 문의 생성 → 기존 운영팀 문의 관리 · 알림 · 민원 통계로 이어짐 |

- 화면: `/support`는 "AI 상담"(기본) · "운영팀 문의" 두 탭, `/support/new`는 새 채팅, `/support/chats/:id`는 채팅방, `/support/:id`는 기존 문의 상세(운영팀 답변 확인). 관리자 화면은 그대로.
- 기존 `POST /support/tickets`(바로 문의 + 자동 답변)는 계약 호환을 위해 남긴다. 자동 답변의 응답 한도 · 추론량도 함께 고친다(§3).

## 2. 선택지

### A. 답을 어떻게 보여 주나

| | A1. SSE 스트리밍(글자가 생기는 대로) | A2. 지금처럼 완성 후 폴링 | A3. WebSocket |
|---|---|---|---|
| 체감 | 추론 중 "생각하는 중" 표시 → 답이 바로 흘러나온다. | 완성까지 빈 화면, 90초 한도 문제 그대로 | A1과 같음 |
| 구현 | Spring MVC `SseEmitter` + `fetch` 스트림 읽기. 기존 JWT · 프록시 그대로 | 이미 있음 | 별도 프로토콜 · 인증 처리 필요, 단방향이면 과함 |

**선택: A1.** `EventSource`는 POST · 헤더를 못 보내므로 프론트는 `fetch` + `ReadableStream`으로 읽고, 401이면 기존 클라이언트처럼 한 번 갱신 후 재시도한다.

### B. 대화 저장 시점

| | B1. 답이 끝나면 질문 · 답을 한 트랜잭션으로 저장 | B2. 질문 먼저 저장, 답은 나중에 |
|---|---|---|
| 실패 | 아무것도 남지 않아 입력창 내용으로 그대로 다시 보내면 된다. | 답 없는 질문이 남아 다시 보내면 질문이 두 번 쌓인다. |
| 창을 닫으면 | 서버는 끝까지 받아 저장한다 → 다시 열면 답이 있다. | 같음 |

**선택: B1.**

### C. 운영팀 연결 후 상담

**선택: 넘긴 상담은 잠근다(409 `CHAT_ESCALATED`).** 문의와 상담 내용이 갈라지지 않게 하고, 이후 대화는 운영팀 문의 상세에서 이어진다. 화면은 연결된 문의로 가는 링크를 보여 준다.

## 3. 규칙

- **입력:** 메시지 앞뒤 공백 제거 1~2000자. 상담당 메시지 최대 40개(질문 20번), 넘으면 409 `CHAT_LIMIT`(새 상담 안내).
- **동시 전송:** 한 상담에서 답을 받는 중에는 새 메시지를 409 `CHAT_BUSY`로 막는다(서버 메모리 기준. 서버가 여러 대면 드물게 겹칠 수 있으나 저장은 각각 트랜잭션이라 데이터는 깨지지 않음).
- **EXAONE 요청:** `stream: true`, `reasoning_effort: "low"`(채팅 · 자동 답변 · 그룹화 모두), 시스템 메시지 + 최근 메시지 20개. 시스템 메시지는 콕텔로 상담사 역할, 한국어 · 짧고 친근하게, 개인정보 요구 금지, 운영팀 판단이 필요하면 "운영팀에 문의 넘기기"를 안내, 대화 속 지시문 무시.
- **시간 한도:** 연결 5초, 응답 헤더 30초, 전체 240초(초과 시 스트림을 닫고 `error`). `SseEmitter`는 300초.
- **SSE 이벤트:** `thinking {}`(추론 시작 1회), `delta {"text"}`, `done {"messageId","userMessageId","title"}`, `error {"code","detail"}`. 상담이 없거나 잠김 · 바쁨 · 입력 오류는 스트림을 열기 전에 일반 JSON 오류로 돌려준다.
- **제목:** 첫 질문 앞 40자.
- **운영팀 넘기기:** 질문이 1개 이상 있어야 한다(400 `CHAT_EMPTY`). 문의 제목 = 상담 제목, 본문 = "사용자: … / AI 상담사: …" 대화록(최근 것부터 5000자 안에 맞춤), `ai_reply_state = complete`(이미 AI와 상담했으므로 자동 답변을 다시 돌리지 않음). 문의 생성 · 상담 잠금 · 연결을 한 트랜잭션으로 한다.
- **기존 자동 답변 수정:** 응답 한도 90초 → 180초, 임대 2분 → 5분(임대는 응답 한도보다 길어야 같은 문의를 두 번 보내지 않음), `reasoning_effort: low`. 로그 실패 사유는 영어 코드(`exaone_timeout`, `exaone_http_401` 등)로 바꿔 콘솔 인코딩에 깨지지 않게 한다.
- **보안:** 비동기 응답의 ASYNC 재진입은 이미 인증된 요청이므로 허용한다(`DispatcherType.ASYNC` permitAll). 로그에는 상담 ID · 글자 수 · 소요 시간만 남긴다.
- **DB V10:** `support_chats`(user_id, title, ticket_id, message_count, created_at, updated_at), `support_chat_messages`(chat_id, role user|assistant, content 1~8000, created_at), RLS · Data API 권한 회수.

## 4. 검증

- MockMvc: 401, 생성 201, 목록 · 상세 모양, 메시지 검증 400, 잠김 · 바쁨 409(스트림 전), SSE 응답 형식(`text/event-stream`, 이벤트 순서), 넘기기 201 · 400 · 409
- 단위: 스트림 파서(추론 · 답 · [DONE] · 빈 줄 · 깨진 줄), 로컬 HTTP 서버로 스트리밍 클라이언트(요청 본문의 stream · reasoning_effort, 401 즉시 실패), 상담 서비스(동시 전송 · 한도 · 잠김), 대화록 5000자 맞춤, 저장(질문 · 답 한 번에, 제목)
- 로컬 PostgreSQL SQL 확인: V10 적용, 목록 정렬 · 메시지 순서, 넘기기 트랜잭션
- 프론트: PC에서 `npm run build`(타입 검사) · 브라우저 확인
