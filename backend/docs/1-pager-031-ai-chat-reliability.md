# 1-Pager 031: AI 상담 장애 경로

- 작성일: 2026-12-07
- 상태: 완료(수동 점검 대기)
- 근거: 재점검 27 · 28 · 33 · 29(보류), 기획 리뷰 7 · 8, 결정 6. [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/031-ai-chat-reliability` · 마이그레이션 `V22__chat_request_id.sql` · 선행 026

## 1. 문제

| 번호 | 현상 | 원인 |
|---|---|---|
| 28 | 중간에 끊긴 AI 답변이 완성된 답처럼 저장됨. 브라우저도 완료를 확인하지 않음 | `ExaoneStreamClient.read`가 `[DONE]` 없이 스트림이 끝나도 `finish(answer)`로 정상 처리. `Chat.tsx`는 `done`을 보지 않고 항상 성공처럼 다시 읽는다 |
| 27 | AI 첫 답변이 실패하면 운영팀에 문의할 방법이 없음 | 이관 버튼은 저장된 대화가 있어야 켜진다. 직접 문의 화면이 없다(`POST /support/tickets`는 있음) |
| 33 | 자동 답변이 최종 실패했는데 "지연"으로 보임 | `text.ts`의 `failed` 문구 |
| 29 | (보류) 서버가 여러 대면 같은 상담에 동시에 답을 만들 수 있음 | `busyChats`가 메모리 집합 |

**리뷰 7:** 서버가 질문·답을 저장한 **뒤** `done`을 보내기 전에 연결이 끊기면, 브라우저는 실패로 보고 같은 질문을 다시 보내 중복이 생긴다. 끝나는 경우를 나눠서 다르게 처리한다.

| 상황 | 서버 | 화면 |
|---|---|---|
| AI가 완료 신호 없이 끊김 | 저장하지 않고 `error`(`AI_INCOMPLETE`) | "답변이 중간에 끊겼어요. 다시 보내 주세요." + 질문을 입력창에 되돌림 |
| 서버 저장 뒤 브라우저 연결이 끊김 | 이미 저장됨 | `done`·`error` 없이 끝나면 상담 기록을 다시 읽어 답을 보여 줌 |
| 답을 만드는 중 브라우저 연결이 끊김 | 끝까지 받아 저장 | 다시 읽었을 때 답이 없으면 "답을 만드는 중이에요" 안내. 같은 `requestId`로 다시 보내면 저장된 답을 받거나 `CHAT_BUSY` |

## 2. 설계 — 백엔드

### 2-1. 완료 신호 없는 스트림 (`helpdesk/ai`)

- 새 클래스 `public class AiStreamIncompleteException extends AiReplyException`(`helpdesk/ai` 패키지, `helpdesk/service`의 `ChatStreamService`가 잡으므로 `public`): 생성자 `public AiStreamIncompleteException() { super("exaone_incomplete", true); }`.
- `ExaoneStreamClient.read`: 루프가 `[DONE]`(`Kind.DONE`) 없이 끝나면 `finish(answer)` 대신

```java
log.warn("event=exaone.stream_incomplete chars={}", answer.length());
throw new AiStreamIncompleteException();
```

  `DONE` 분기의 `return finish(answer)`는 그대로다.
- **적용 범위는 AI 상담 하나다.** `ExaoneStreamClient`를 부르는 곳은 `ChatStreamService`뿐이다. 티켓 자동 답변(`TicketReplyWorker`)과 다른 AI 작업(`CensorWorker`, `PostOpinionClassifier`, `AbvEstimator`)은 비스트리밍 `ExaoneClient.reply`를 쓰므로 이 변경과 관계없다. 이 경로들은 응답을 JSON 하나로 받는다. 그래서 중간에 끊기면 JSON 해석이나 연결 오류(`RestClientException`)로 실패하고, 기존 재시도 규칙(`retryable=true`)을 이미 탄다. 031은 `ExaoneClient`를 고치지 않는다.
- **수동 확인 필수:** 실제 EXAONE 응답이 `data: [DONE]`으로 끝나는지 개발 환경에서 상담 한 번으로 확인한다(`StreamChunk` 주석은 docs.exaone.ai 기준 `[DONE]`으로 끝난다고 적혀 있다). 정상 답이 `AI_INCOMPLETE`가 되면 멈추고 알린다 — 그때는 `choices[0].finish_reason`을 완료 신호로 추가하는 설계가 필요하다.

### 2-2. `ChatStreamService.run`

`AiReplyException` 분기 **앞에** 추가:

```java
} catch (AiStreamIncompleteException e) {
    sink.send("error", Map.of("code", "AI_INCOMPLETE", "detail", "답변이 중간에 끊겼어요. 다시 보내 주세요."));
```

### 2-3. 중복 저장 방지 `requestId`

**마이그레이션 `V22__chat_request_id.sql`:**

```sql
-- 1-Pager 031: 같은 질문 재전송을 한 번만 저장한다(사용자 메시지 행에만 채움).
ALTER TABLE koktelo.support_chat_messages ADD COLUMN request_id UUID;
CREATE UNIQUE INDEX uk_chat_messages_request
    ON koktelo.support_chat_messages (chat_id, request_id) WHERE request_id IS NOT NULL;
```

(테이블 이름이 다르면 V10의 실제 이름을 쓴다.)

**입력:** `ChatDtos.ChatMessageInput`에 선택 필드 `UUID requestId`를 더한다(없어도 된다 — 이전 화면 호환). Jackson이 UUID 형식이 아니면 400을 낸다.

**`ChatStore`:**

```java
public Long addMessage(Long chatId, String role, String content, Instant at, UUID requestId)  // 기존 메서드는 requestId=null로 위임
public Optional<SavedTurnRow> findTurn(Long chatId, UUID requestId)
    // SELECT q.id AS question_id,
    //        (SELECT a.id FROM koktelo.support_chat_messages a
    //         WHERE a.chat_id = q.chat_id AND a.role = 'assistant' AND a.id > q.id ORDER BY a.id LIMIT 1) AS answer_id
    // FROM koktelo.support_chat_messages q WHERE q.chat_id = :chatId AND q.request_id = :requestId
```

질문과 답은 `saveTurn`의 한 트랜잭션에서 이어서 저장되고 상담마다 한 번에 하나만 처리하므로(`busyChats`), 질문 바로 다음 assistant 행이 그 답이다.

**`ChatService`:**
- `saveTurn(userId, chatId, question, answer, requestId)`: 질문 행에 `requestId`를 넣는다.
- `findSavedTurn(userId, chatId, requestId)`: 소유자 확인 후 `findTurn` → `SavedTurn(userMessageId, messageId, title)`(현재 상담 제목).

**`ChatStreamService.start(userId, chatId, question, requestId)`:**

```java
if (requestId != null) {
    Optional<SavedTurn> saved = chatService.findSavedTurn(userId, chatId, requestId);
    if (saved.isPresent()) {                      // 이미 저장된 질문: AI를 부르지 않고 저장된 답으로 끝낸다
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
        sendDone(emitter, saved.get());           // run()의 done과 같은 데이터 모양
        emitter.complete();
        return emitter;
    }
}
...기존(이력 조회, busyChats, 실행기)...
```

- `run()`의 저장 단계에서 `DuplicateKeyException`이 나면(같은 `requestId`가 그사이 저장됨) `findSavedTurn`으로 읽어 `done`을 보낸다.
- `SupportChatController`는 `input.requestId()`를 넘긴다.

### 2-4. 29 보류 사유 (구현하지 않음)

지금은 Vercel 컨테이너 한 대라 `busyChats`로 충분하다. 여러 대로 늘리면 `support_chats`에 `busy_until` 열을 두고 `UPDATE ... SET busy_until = now() + 2분 WHERE id = :id AND (busy_until IS NULL OR busy_until < now())`로 처리 권한을 잡는다(`TicketAiStore.claim`과 같은 방식). 이 문단을 클래스 주석에도 짧게 남긴다.

## 3. 설계 — 프런트엔드

### 3-1. 스트림 결과 판정 순수 함수 (새 파일 `features/support/chatOutcome.ts` + `.test.ts`)

```ts
export type StreamEnd = { sawDone: boolean; errorCode?: string; threw: boolean }
export type Outcome = 'done' | 'failed' | 'unknown'

/** done이면 성공, error 이벤트나 요청 예외면 실패, 아무 신호 없이 끝나면 모름(서버에 저장됐을 수 있음). */
export function streamOutcome(end: StreamEnd): Outcome {
  if (end.sawDone) return 'done'
  if (end.errorCode || end.threw) return 'failed'
  return 'unknown'
}

/** 다시 읽은 기록의 마지막이 이 질문과 그 답이면 저장된 것으로 본다. */
export function answerSaved(messages: { role: string; content: string }[], question: string): boolean {
  const last = messages.at(-1)
  const before = messages.at(-2)
  return last?.role === 'assistant' && before?.role === 'user' && before.content.trim() === question.trim()
}

/** 실패한 질문을 그대로 다시 보내면 같은 requestId를 쓴다. 내용이 바뀌면 새 ID. */
export function requestIdFor(question: string, lastFailed: { question: string; requestId: string } | null, newId: () => string): string {
  return lastFailed && lastFailed.question === question.trim() ? lastFailed.requestId : newId()
}
```

(`messages`의 모양은 `types.ts`의 `ChatMessage`(`Chat.messages`)를 따른다.)

### 3-2. `features/support/Chat.tsx`

- `useChatStream`에 `const [lastFailed, setLastFailed] = useState<{ question: string; requestId: string } | null>(null)`.
- `send`: `const requestId = requestIdFor(question, lastFailed, () => crypto.randomUUID())`, `streamAnswer(..., requestId, ...)`가 `api.stream(path, { content: question, requestId }, ...)`로 보낸다.
- `streamAnswer`는 `sawDone`(`done` 이벤트), `errorCode`, `threw`를 모아 `{ chatId, outcome, failure }`를 돌려준다.
- 결과 처리:
  - `done` → 기존처럼 다시 읽고, `setLastFailed(null)`.
  - `failed` → 질문을 입력창에 되돌리고 오류 표시, `setLastFailed({ question, requestId })`. `CHAT_BUSY`면 "아직 답을 만드는 중이에요. 잠시 뒤 다시 보내 주세요."
  - `unknown` → 상담 상세를 `api.get`으로 다시 읽어 `answerSaved`면 성공 처리. 아니면 `setLastFailed({ question, requestId })`, 질문을 입력창에 되돌리고 안내 "답을 만드는 중이에요. 잠시 뒤 새로 고치거나 같은 질문을 다시 보내 주세요(중복으로 저장되지 않아요)."
- 오류 영역 아래에 **"운영팀에 직접 문의"** 링크: `<Link to="/support/tickets/new" state={{ question }}>`. 이관 버튼(저장된 대화가 있어야 함)과 별개로 항상 보인다.

### 3-3. 직접 문의 화면 (27)

- 새 파일 `features/support/TicketNew.tsx`, 라우트 `support/tickets/new`(`app/App.tsx`의 `support/:id`와 충돌하지 않는다 — 세그먼트 수가 다르다). 로그인 필요 여부는 다른 `support` 경로와 같게 한다.
- 폼: 제목(필수, 최대 120), 내용(필수, 최대 5000). `location.state?.question`이 있으면 내용에 미리 채우고 제목은 앞 40자로 채운다. 033에서 쓰는 `location.state?.title`·`body`도 받는다.
- 제출: `api.post<{ id: string }>('/support/tickets', { title, body })` → `invalidate('/support')` → `/support/{id}`로 이동. 오류는 `FormError`.
- 안내 문구(결정 6, 제출 버튼 위):
  > 문의를 남기면 AI가 먼저 답을 달 수 있고, 운영팀이 이어서 확인해요. 답변을 만들기 위해 문의 내용이 외부 AI(EXAONE)에 전달돼요.
- `SupportHome.tsx`의 "새 상담" 옆에 `<Link to="/support/tickets/new" className="button button-glass">운영팀에 직접 문의</Link>`.

### 3-4. 33 문구 (`shared/text.ts`)

`aiStates.failed`: `'자동 답변 지연'` → `'자동 답변 실패 · 운영팀이 직접 답해요'`.

## 4. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `db/migration/V22__chat_request_id.sql` | 새 파일 |
| `helpdesk/ai/AiStreamIncompleteException.java` | 새 파일 |
| `helpdesk/ai/ExaoneStreamClient.java` | 완료 신호 없는 종료 |
| `helpdesk/service/ChatStreamService.java`, `ChatService.java` | `AI_INCOMPLETE`, `requestId` |
| `helpdesk/repository/ChatStore.java` | `request_id` 저장·조회 |
| `helpdesk/dto/ChatDtos.java`, `helpdesk/web/SupportChatController.java` | `requestId` |
| `frontend/src/features/support/chatOutcome.ts` (+ `.test.ts`) | 새 파일 |
| `frontend/src/features/support/Chat.tsx`, `SupportHome.tsx`, `TicketNew.tsx`(새), `app/App.tsx` | 3-2, 3-3 |
| `frontend/src/shared/text.ts` | 33 |
| `frontend/API-CONTRACT.md` | `requestId`, `AI_INCOMPLETE`, 재전송 규칙, 직접 문의 화면과 AI 고지 |

## 5. 하지 말 것

- 완료 신호 없이 끝난 답을 저장하지 않는다.
- 브라우저가 `unknown`일 때 새 `requestId`로 자동 재전송하지 않는다.
- 직접 문의 API를 새로 만들지 않는다(기존 `POST /support/tickets`).
- 29(임대 열)를 구현하지 않는다.

## 6. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| `[DONE]` 없이 끝난 스트림은 `AiStreamIncompleteException`, 저장 안 됨 | 단위 | `ExaoneStreamClientTest`(입력 스트림으로 `data:` 줄만 주고 `[DONE]` 없음), `ChatStreamServiceTest`(`error` 코드 `AI_INCOMPLETE`, `saveTurn` 미호출) |
| 같은 `requestId`로 다시 보내면 AI 호출 없이 저장된 답으로 `done`, 저장은 1건 | DB 통합 · 단위 | `HelpdeskDatabaseIT.sameRequestIdSavesOnce`(두 번 저장 시도 → 질문 행 1개), `ChatStreamServiceTest`(저장된 턴이 있으면 클라이언트 미호출) |
| 스트림 종료 판정 | node 단위 | `chatOutcome.test.ts`: done/error/예외/신호 없음, `answerSaved` 참·거짓, `requestIdFor` 재사용·새 ID |
| AI가 멈춘 상태에서도 직접 문의가 운영자 목록에 도착 | 웹 | 문의 생성 웹 테스트: AI 리스너가 실패해도 201, 관리자 목록 조회에 포함 |
| 실제 EXAONE 응답이 `[DONE]`으로 끝남 | **수동** | 개발 환경 상담 1회 → 답 저장 확인. 날짜·결과 기록 |

## 7. 검증 결과

- 2026-12-08 · [구현 커밋 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/48020291106)에서 `backend`·`frontend` 통과. [DB 통합 테스트 게이트](https://github.com/yuki-croft/koktelo-v2/actions/runs/48020291106/job/147319402820#step:7:1) 통과, 10개 클래스에서 테스트 36개 실행, 건너뜀 0.
- 단위·웹 테스트에서 `[DONE]` 없는 상담을 저장하지 않고 `AI_INCOMPLETE`를 보내는 동작, 저장된 요청 ID의 `done` 반환, 자동 답변 오류가 있는 직접 문의의 접수·관리자 조회를 확인했다. PostgreSQL에서 같은 요청 ID는 질문·답을 한 쌍만 저장했다.
- 수동 점검 대기. 개발 환경에서 실제 EXAONE 상담을 열어 `data: [DONE]` 수신 및 답변 저장을 확인하고 날짜와 결과를 기록한다.
- [PR 최신 검사](https://github.com/yuki-croft/koktelo-v2/pull/8/checks)
