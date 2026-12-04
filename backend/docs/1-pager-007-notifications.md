# 1-Pager 007 — 알림 조회 · 읽음 처리

- 작성일: 2026-12-04
- 상태: 진행(사용자 요청 "이제 api 작업 시작하자", 2026-12-04)
- 근거: 계약 AUTH_ACCOUNT_NOTIFICATIONS(`GET /me/notifications`, `PUT /me/notifications/:id/read`) · notification_rules, `Account.tsx`의 `Notifications`, `types.ts`의 `Notification`, V7 `notifications`

## 1. 범위

| 경로 | 권한 | 응답 |
|---|---|---|
| `GET /me/notifications?page&size` | JWT | `Page<Notification>`, 최신순(`created_at DESC, id DESC`) |
| `PUT /me/notifications/:id/read` | JWT, 본인 알림만 | 204, 멱등 |

- `Notification = { id: string, title, description, targetPath: string \| null, createdAt, read }`. `read`는 `read_at IS NOT NULL`이다.
- 화면은 안 읽은 알림을 누르면 읽음 처리 후 `targetPath`로 이동하고, 목록을 다시 읽는다.
- **제외:** 안 읽은 개수 API, 모두 읽음, 알림 삭제, 오래된 알림 정리. 계약과 화면에 없다. 종 아이콘에 숫자 표시가 필요해지면 `idx_notifications_user_unread` 인덱스로 바로 추가할 수 있다.

## 2. 선택지

### A. 조회 방식

| | A1. 기존 `NotificationStore`에 SQL 조회 추가 | A2. JPA 엔티티 + Spring Data 리포지토리 |
|---|---|---|
| 코드 | 클래스 하나에 쓰기 · 조회 · 읽음이 모인다. | 엔티티 · 리포지토리를 새로 만들고, 쓰기 SQL과 두 갈래가 된다. |
| 읽음 처리 | `UPDATE … WHERE id AND user_id` 한 문장으로 본인 확인과 갱신을 같이 한다. | 읽고 → 본인 확인 → 저장, 쿼리 두 번. |
| 페이지 | `LIMIT/OFFSET`과 `count(*)`를 직접 쓴다(즐겨찾기와 같은 방식). | `Page`를 그대로 받는다. |

**선택: A1.** 연관 관계가 없는 단순한 표라 엔티티의 이점이 작고, 읽음 처리가 한 문장으로 끝난다. 1-Pager 006 §2B에서 "조회 기능을 만들 때 엔티티로 옮긴다"고 적었지만, 위 이유로 SQL을 유지한다.

### B. 남의 알림 · 없는 알림 읽음 요청

| | B1. 둘 다 404 `NOTIFICATION_NOT_FOUND` | B2. 남의 알림은 403 |
|---|---|---|
| 정보 노출 | 다른 사람 알림 ID가 있는지 알 수 없다. | ID 존재 여부가 드러난다. |
| 구현 | 갱신 건수 0 → 404, 한 번에 판단 | 존재 확인 쿼리가 따로 필요 |

**선택: B1.**

## 3. 규칙

- **읽음 멱등:** 이미 읽은 알림을 다시 요청해도 204이고, 처음 읽은 시각(`read_at`)은 바뀌지 않는다(`COALESCE`).
- **page · size:** 다른 목록과 같다(page ≥ 0, 1 ≤ size ≤ 100, 기본 20). 즐겨찾기 · 댓글 컨트롤러에 복사돼 있던 `PageQuery`를 `common/web/PageQuery`로 합친다(동작 변화 없음).
- **id:** 숫자가 아니면 400(기존 경로 변수 처리와 같음).
- **시각:** `createdAt`은 다른 응답과 같은 ISO-8601 UTC 문자열이다.

## 4. 검증

- MockMvc: 비로그인 401, 목록 모양(`id` 문자열, `targetPath` null 허용, `read`), size 101 → 400, 읽음 204, 404 오류 전달
- 단위: 갱신 0건 → 404, `totalPages` 계산
- 로컬 PostgreSQL SQL 확인: 최신순, 남의 알림 갱신 0건, 두 번 읽어도 `read_at` 유지
- DB 통합(`KOKTELO_IT_DB_URL`이 있을 때만): 다른 사용자가 댓글 → 글쓴이 목록에 안 읽은 알림 1건 → 읽음 → `read=true`, 다른 사용자의 읽음 요청은 404
