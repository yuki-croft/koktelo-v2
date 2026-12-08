# 1-Pager 028: 신고 처리 상태 전이 · 근거 보존

- 작성일: 2026-12-07
- 상태: 완료
- 근거: 재점검 08 ~ 15, 기획 리뷰 4 · 5, 결정 3 · 4 · 5. [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/028-report-decision` · 마이그레이션 `V20__report_snapshot.sql` · 선행 027

## 1. 문제

| 번호 | 현상 | 원인 |
|---|---|---|
| 08 | 두 운영자가 같은 신고를 동시에 처리하면 기록은 "기각"인데 글은 숨겨질 수 있음 | `ReportStore.changeState`가 `WHERE id`만 본다 |
| 10 | 작성자 수정과 운영자 숨김이 겹치면 숨김이 풀릴 수 있음 | `Post.hidden`이 엔티티 저장으로 함께 갱신된다 |
| 09 | 신고 뒤 글이 수정되면 운영자는 바뀐 글을 보고, 숨긴 뒤에는 링크가 404 | 신고에 글 ID와 사유만 있고, 목록은 현재 제목을 조인한다 |
| 11 | "처리 완료"가 글을 숨긴다는 것을 모름 | 버튼 문구 |
| 12 | 신고로 숨긴 글이 같은 브라우저의 도감에 남음 | 신고 처리 성공 시 `/cocktails` 캐시를 비우지 않는다 |
| 13 | 자기 글·이미 신고한 글에도 신고 폼이 열림 | 버튼이 항상 보인다 |
| 14 | 공백만 적은 신고는 아무 반응이 없음 | 빈 값이면 조용히 끝낸다 |
| 15 | 신고 정책이 문서에 없음 | 문서 |

## 2. 결정

- 상태 전이는 `open → dismissed`, `open → actioned` 두 가지뿐이다. **재개(`open`으로 되돌리기)는 API에서 뺀다**(결정 4).
- `actioned`는 같은 트랜잭션에서 글을 숨기고, **같은 글의 다른 `open` 신고도 `actioned`로 닫는다**(결정 3).
- 신고 접수 때 **제목·본문·레시피·사진**을 스냅샷으로 저장하고, 처리 후 **90일**이 지나면 비운다(결정 5).
- 이 기능 이전의 신고는 소급해서 채우지 않는다. "접수 당시 원문 없음(이 기능 이전 신고)"으로 표시한다.
- 정책(15): 회원 한 명은 글 하나에 신고 한 건. 댓글 신고는 없다. API-CONTRACT에 적는다.

## 3. 설계 — 백엔드

### 3-1. 마이그레이션 `V20__report_snapshot.sql`

```sql
-- 1-Pager 028: 신고 접수 당시 글 스냅샷(제목 · 본문 · 레시피 · 사진). 처리 후 90일이 지나면 비운다.
ALTER TABLE koktelo.reports
    ADD COLUMN post_snapshot      JSONB,
    ADD COLUMN snapshot_media_id  BIGINT REFERENCES koktelo.media (id) ON DELETE SET NULL,
    ADD COLUMN snapshot_purged_at TIMESTAMPTZ;

CREATE INDEX idx_reports_snapshot_media ON koktelo.reports (snapshot_media_id) WHERE snapshot_media_id IS NOT NULL;
CREATE INDEX idx_reports_open_post ON koktelo.reports (post_id) WHERE state = 'open';
```

기존 `ck_reports_state`(open·dismissed·actioned)는 그대로 둔다. 신고는 처음에 `open`이어야 하기 때문이다.

### 3-2. 글 숨김을 SQL로만 바꾼다 (10)

- `community/domain/Post.java`: `hidden` 열에 `updatable = false`를 붙이고 `moderate(boolean)`을 지운다. 이제 작성자의 엔티티 저장은 `hidden`을 쓰지 않는다(`likeCount`와 같은 방식).
- 새 파일 `community/repository/PostModerationStore.java`(JDBC):

```java
/** 글 숨김(1-Pager 028). 엔티티 저장이 덮어쓰지 못하도록 SQL로만 바꾼다. */
@Repository
public class PostModerationStore {

    /** 신고 처리 전에 글 행을 잠근다. 신고 처리의 잠금 순서는 항상 글 → 신고다. 없는 글이면 false. */
    public boolean lock(Long postId)
        // SELECT id FROM koktelo.posts WHERE id = :id FOR NO KEY UPDATE

    /** 삭제되지 않은 글이면 숨김 값을 바꾼다. */
    public boolean setHidden(Long postId, boolean hidden)
        // UPDATE koktelo.posts SET hidden = :hidden WHERE id = :id AND deleted_at IS NULL
}
```

`FOR NO KEY UPDATE`를 쓰는 이유: 신고 접수의 외래 키 검사(`FOR KEY SHARE`)와 충돌하지 않아, 운영자가 처리하는 동안에도 새 신고 접수가 막히지 않는다.

### 3-3. `ReportStore`

`changeState`를 지우고 아래를 추가한다.

```java
/** 새 신고. 이미 신고한 글이면 비어 있다. */
public Optional<Long> add(Long postId, Long reporterId, String reason, String snapshotJson, Long snapshotMediaId)
    // INSERT INTO koktelo.reports (post_id, reporter_id, reason, post_snapshot, snapshot_media_id)
    // VALUES (:postId, :reporterId, :reason, CAST(:snapshot AS jsonb), :mediaId)
    // ON CONFLICT ON CONSTRAINT uk_reports_post_reporter DO NOTHING RETURNING id
    // snapshotMediaId는 Types.BIGINT로 null 허용

public Optional<Long> postIdOf(Long reportId)
    // SELECT post_id FROM koktelo.reports WHERE id = :id

/** open일 때만 결정한다. 이미 처리됐거나 없으면 false. */
public boolean decide(Long reportId, String state, Long handlerId, Instant now)
    // UPDATE koktelo.reports SET state = :state, handled_by = :handler, handled_at = :now
    // WHERE id = :id AND state = 'open'

public Optional<String> stateOf(Long reportId)
    // SELECT state FROM koktelo.reports WHERE id = :id

/** 같은 글의 남은 open 신고를 함께 닫는다(결정 3). */
public int closeOpenFor(Long postId, Long handlerId, Instant now)
    // UPDATE koktelo.reports SET state = 'actioned', handled_by = :handler, handled_at = :now
    // WHERE post_id = :postId AND state = 'open'

/** 관리자 상세 한 건. */
public Optional<ReportDetailRow> detail(Long reportId)
    // SELECT r.id, r.post_id, r.reason, r.state, r.created_at, r.handled_at,
    //        r.post_snapshot::text AS snapshot, r.snapshot_purged_at,
    //        p.title AS current_title, p.hidden, p.deleted_at
    // FROM koktelo.reports r JOIN koktelo.posts p ON p.id = r.post_id WHERE r.id = :id

/** 처리 후 보관 기간이 지난 스냅샷을 비운다. 비운 건수. */
public int purgeSnapshots(Instant handledBefore, Instant now)
    // UPDATE koktelo.reports SET post_snapshot = NULL, snapshot_media_id = NULL, snapshot_purged_at = :now
    // WHERE state <> 'open' AND handled_at < :before AND snapshot_purged_at IS NULL
    //   AND (post_snapshot IS NOT NULL OR snapshot_media_id IS NOT NULL)
```

`ReportDetailRow`는 위 열을 그대로 담는 `record`로 `ReportStore` 안에 둔다.

### 3-4. 처리 서비스 (`CommunityModerationService`)

```java
@Transactional
public void setHidden(Long postId, boolean hidden) {
    if (!moderationStore.setHidden(postId, hidden)) {
        throw new ApiException(ErrorCode.POST_NOT_FOUND);
    }
}

@Transactional
public void changeReportState(Long adminId, Long reportId, String state) {
    Long postId = reportStore.postIdOf(reportId)
            .orElseThrow(() -> new ApiException(ErrorCode.REPORT_NOT_FOUND));
    moderationStore.lock(postId);                       // 1) 글 잠금(순서: 글 → 신고)
    Instant now = clock.instant();
    if (!reportStore.decide(reportId, state, adminId, now)) {   // 2) open일 때만
        String current = reportStore.stateOf(reportId)
                .orElseThrow(() -> new ApiException(ErrorCode.REPORT_NOT_FOUND));
        throw new ApiException(ErrorCode.REPORT_ALREADY_HANDLED,
                ErrorCode.REPORT_ALREADY_HANDLED.message(), Map.of("state", current));
    }
    if ("actioned".equals(state)) {
        moderationStore.setHidden(postId, true);         // 3) 글 숨김(삭제된 글이면 0행, 무시)
        reportStore.closeOpenFor(postId, adminId, now);  // 4) 같은 글의 다른 open 신고 닫기
    }
}
```

- **왜 글을 먼저 잠그나:** 두 운영자가 같은 글의 **서로 다른** 신고를 동시에 `actioned`하면, 글 잠금 없이는 A(신고1 잠금 → 글 → 신고2 대기)와 B(신고2 잠금 → 글 대기)가 서로를 기다린다. 모든 처리 경로가 글을 먼저 잠그면 한 줄로 선다.
- `decide`는 조건이 그 행의 `state` 열이므로, 다른 트랜잭션이 먼저 바꾸고 커밋하면 PostgreSQL이 바뀐 행으로 조건을 다시 판단해 0행이 된다.
- `ErrorCode`에 추가: `REPORT_ALREADY_HANDLED(HttpStatus.CONFLICT, "이미 다른 운영자가 처리한 신고예요. 목록을 새로 불러올게요.")`.
- **조회 필터와 결정 입력의 검증을 나눈다.** `ModerationDtos.REPORT_STATES`(`"open|dismissed|actioned"`)는 **그대로 둔다**. 목록 조회 `GET /admin/reports?state=`(`AdminCommunityController`의 목록 쿼리)가 이 상수를 쓰고, 화면의 "접수" 필터가 `state=open`을 보내기 때문이다.
- 새 상수 `public static final String REPORT_DECISIONS = "dismissed|actioned";`를 더하고, `ReportStateInput.state`의 `@Pattern`만 `REPORT_DECISIONS`로 바꾼다. `PATCH /admin/reports/{id}`에 `open`을 보내면 기존 검증 오류(400 `VALIDATION_FAILED`, `errors[0].field = state`)가 된다. 메시지는 "처리 결과는 dismissed 또는 actioned만 보낼 수 있어요."
- 기존 `AdminCommunityControllerTest.reportsFilterByStateAndValidateIt`(GET `state=open` → 200, `state=closed` → 400)는 **고치지 않는다**.
- 프런트는 지금도 PATCH로 `open`을 보내지 않는다(접수 상태 신고에만 기각·처리 버튼이 있음). `AdminCommunity.tsx`의 `ReportDecision` 타입만 `state: 'dismissed' | 'actioned'`로 좁힌다. `types.ts`의 `Report['state']`와 목록 상태 필터는 그대로다.

### 3-5. 신고 접수 때 스냅샷 (`ReportService.report`)

`PostRecipeRepository`와 `ObjectMapper`를 주입한다.

```java
@Transactional
public Long report(Long reporterId, Long postId, String reason) {
    Post post = postRepository.findVisible(postId).orElseThrow(...기존...);
    if (post.isWrittenBy(reporterId)) { ...기존... }
    RecipeView recipe = recipeRepository.findById(postId).map(PostMapper::recipe).orElse(null);
    ReportSnapshot snapshot = new ReportSnapshot(post.getTitle(), post.getBody(),
            post.getImageMediaId() == null ? null : String.valueOf(post.getImageMediaId()),
            recipe, clock.instant().toString());
    return store.add(postId, reporterId, reason, toJson(snapshot), post.getImageMediaId())
            .orElseThrow(() -> new ApiException(ErrorCode.REPORT_DUPLICATE));
}
```

- 새 `record ReportSnapshot(String title, String body, String imageMediaId, RecipeView recipe, String capturedAt)`를 `community/dto/ModerationDtos.java`에 둔다. JSON 직렬화는 주입받은 `ObjectMapper`로 한다(`JsonProcessingException`은 `IllegalStateException`으로 감싼다).
- `PostMapper.recipe`는 같은 패키지(`community.service`)에서 쓸 수 있다.
- `Clock`이 없으면 주입한다. 글 getter 이름(`getTitle`, `getBody`)이 다르면 실제 이름을 쓴다.

### 3-6. 관리자 상세와 사진

- `GET /api/v1/admin/reports/{id}` → `AdminReportDetail`:

```java
public record AdminReportDetail(
        String id, String postId, String reason, String state, String createdAt, String handledAt,
        String postStatus,          // "visible" | "hidden" | "deleted" (deleted가 hidden보다 우선)
        String currentTitle,
        String snapshotStatus,      // "captured" | "missing"(이 기능 이전 신고) | "purged"(보관 기간 지남)
        ReportSnapshot snapshot) {} // captured일 때만, 아니면 null
```

  `snapshotStatus`: `post_snapshot`이 있으면 `captured`, 없고 `snapshot_purged_at`이 있으면 `purged`, 둘 다 없으면 `missing`. 없는 ID는 404 `REPORT_NOT_FOUND`.

- `GET /api/v1/admin/media/{mediaId}` → `MediaService.openForAdmin`(027). 응답 헤더 `Cache-Control: no-store`. 위치는 `admin/web/AdminMediaController.java`. `/api/v1/admin/**` 경로라 `SecurityConfig`가 관리자만 허용한다.
- 스냅샷의 사진은 공개 조회가 막혀도(숨김) 이 경로로 열 수 있다.

### 3-7. 사진 정리에서 스냅샷 사진 제외

027의 `MediaStore.claimForCleanup` 안쪽 `WHERE`에 추가:

```sql
  AND NOT EXISTS (SELECT 1 FROM koktelo.reports r WHERE r.snapshot_media_id = c.id)
```

(`(A OR B) AND NOT EXISTS ...`가 되도록 괄호를 맞춘다.) 스냅샷은 사진이 `attached`인 공개 글에서만 만들어지고, 정리는 `pending`이 된 지 24시간 뒤에만 하므로 둘이 겹치지 않는다. 외래 키 `ON DELETE SET NULL`은 마지막 방어선이다.

### 3-8. 90일 보관 (`DailyHousekeeping`)

`Summary`에 `snapshotsPurged`를 더하고 단계를 추가한다.

```java
static final Duration SNAPSHOT_RETENTION = Duration.ofDays(90);
int snapshotsPurged = step("report_snapshot", () -> reportStore.purgeSnapshots(now.minus(SNAPSHOT_RETENTION), now));
```

비운 스냅샷이 가리키던 사진은 다음 사진 정리에서 일반 `pending` 사진처럼 지워진다(오래전에 `pending`이 된 경우 바로 대상).

## 4. 설계 — 프런트엔드

### 4-1. API 클라이언트 (`shared/api/client.ts`)

- `RequestOptions`에 `responseType?: 'json' | 'blob'`를 더한다. `fetchJson`에서 `response.ok`이고 `responseType === 'blob'`이면 `return (await response.blob()) as T`(JSON 검사를 건너뜀).
- `request`에 마지막 인자 `responseType`을 더해 `fetchJson`까지 넘긴다. 갱신 재시도 경로에도 넘긴다.
- `api.blob = (path: string, signal?: AbortSignal) => request<Blob>('GET', path, undefined, signal, 'blob')`.
- `types.ts`의 `ProblemDetail`에 `state?: string`을 더한다. `Report['state']`는 그대로(`open | dismissed | actioned`).

### 4-2. 관리자 신고 화면 (`features/admin/AdminCommunity.tsx`)

- **무효화 하나로(12):** 파일 안에 `const refreshModeration = () => invalidate('/admin/reports', '/admin/posts', '/posts', '/cocktails')`를 두고, 글 숨김(`visibility`)과 신고 처리(`action`)의 `onSuccess`가 둘 다 이것을 쓴다.
- **409 처리(08):** `action`의 `onError`에서 `error instanceof ApiError && error.status === 409`이면 `invalidate('/admin/reports')`. 메시지는 기존 `FormError`가 서버 문구로 보여 준다.
- **버튼(11):** "처리 완료" → **"게시글 숨기고 처리"**. 누르면 먼저 확인한다:
  `window.confirm('이 게시글을 숨기고, 같은 글의 다른 신고도 함께 처리할까요? 도감에 등록된 레시피라면 도감에서도 숨겨져요.')`. 취소하면 아무것도 하지 않는다. "기각"은 확인 없이 그대로.
- 상태 필터의 `actioned` 라벨 "처리 완료"는 "숨김 처리"로 바꾼다(`reportStates`, `reportStateText` 둘 다).
- **상세(09):** `ReportRow`의 글 제목 `Link`(공개 상세로 가는 링크)를 지우고 제목 옆에 "근거 보기" 버튼을 둔다. 펼치면 `ReportEvidence`를 렌더한다.

```tsx
function ReportEvidence({ id }: { id: string }) {
  const detail = useResource<AdminReportDetail>(`/admin/reports/${segment(id)}`)
  // AsyncData로 감싸고:
  // - postStatus: '현재 글: 공개 · 숨김 · 삭제됨' + currentTitle
  // - snapshotStatus === 'missing' → '접수 당시 원문 없음(이 기능 이전 신고)'
  // - snapshotStatus === 'purged'  → '보관 기간(처리 후 90일)이 지나 접수 당시 원문을 지웠어요'
  // - captured → '접수 당시 원문 · {capturedAt 날짜}' 아래 제목, 본문(formatted-text), 사진, 레시피(이름 · 재료 · 조주법)
}

function AdminPhoto({ mediaId }: { mediaId: string }) {
  // useQuery({ queryKey: ['admin-media', mediaId], queryFn: ({ signal }) => api.blob(`/admin/media/${segment(mediaId)}`, signal), staleTime: Infinity })
  // useEffect로 URL.createObjectURL(blob) → <img src>, 정리 함수에서 URL.revokeObjectURL
  // 실패하면 '사진을 불러오지 못했어요'
}
```

`<img>`는 Bearer 토큰을 보낼 수 없어서 blob URL을 쓴다. CSP `img-src`에 `blob:`이 이미 있다(vercel.json). `AdminReportDetail` 타입은 `types.ts`에 서버 레코드와 같은 모양으로 추가한다.

### 4-3. 글 상세의 신고 (`features/community/Post.tsx`)

- **13:** `post.canEdit`이면 신고 버튼을 렌더하지 않는다. 신고 성공, 또는 `REPORT_DUPLICATE`(409) 응답이면 컴포넌트 상태 `reported=true`로 두고 버튼을 `disabled` + 문구 "신고 접수됨"으로 바꾼다. 새로고침 뒤 유지(`reportedByMe`)는 이번 범위가 아니다.
- **14:** `ReportForm` 제출 때 `reason.trim()`이 비면 입력칸 아래에 `<small className="field-error" role="alert">신고 사유를 입력해 주세요.</small>`를 보이고 입력칸에 `aria-invalid`와 포커스를 준다. 입력하면 오류를 지운다.

## 5. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `db/migration/V20__report_snapshot.sql` | 새 파일 |
| `community/domain/Post.java` | `hidden` `updatable=false`, `moderate` 제거 |
| `community/repository/PostModerationStore.java` | 새 파일 |
| `community/repository/ReportStore.java` | 3-3 |
| `community/service/CommunityModerationService.java` | 3-4, 상세 조회 |
| `community/service/ReportService.java` | 스냅샷 |
| `community/dto/ModerationDtos.java` | `REPORT_DECISIONS` 추가(`ReportStateInput`만 사용, `REPORT_STATES`는 유지), `ReportSnapshot`, `AdminReportDetail` |
| `common/error/ErrorCode.java` | `REPORT_ALREADY_HANDLED` |
| `admin/web/AdminCommunityController.java` | `GET /reports/{id}` |
| `admin/web/AdminMediaController.java` | 새 파일 |
| `media/MediaStore.java` | 정리 조건(3-7) |
| `common/jobs/DailyHousekeeping.java` | 스냅샷 비우기 |
| `frontend/src/shared/api/client.ts`, `types.ts` | `api.blob`, 타입 |
| `frontend/src/features/admin/AdminCommunity.tsx` | 4-2 |
| `frontend/src/features/community/Post.tsx` | 4-3 |
| `frontend/API-CONTRACT.md` | `PATCH /admin/reports/:id`의 값에서 open 제거(`dismissed, actioned`만, 목록 조회 `state` 필터는 open 포함 그대로), 409, 상세·사진 API, 신고 정책(15), 같은 글 신고 일괄 처리 |

## 6. 하지 말 것

- 기존 신고의 스냅샷을 현재 글로 채우지 않는다.
- `Post` 엔티티로 `hidden`을 바꾸는 코드를 새로 만들지 않는다.
- 신고 처리 경로에서 글보다 신고를 먼저 잠그지 않는다.
- 재개 API를 남겨 두지 않는다.

## 7. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 두 운영자가 같은 신고를 동시에 결정하면 하나만 채택(다른 하나는 409) | DB 통합(두 트랜잭션) | `ReportDatabaseIT.concurrentDecisionsOnSameReport`: A가 `dismissed` 결정 후 커밋 전 대기, B가 `actioned` 시도 → A 커밋 → B는 `REPORT_ALREADY_HANDLED`, 글은 숨겨지지 않음 |
| 같은 글의 서로 다른 신고를 동시에 조치해도 교착 없음 | DB 통합 | `ReportDatabaseIT.concurrentActionsOnSamePostDoNotDeadlock`: 두 스레드가 신고1·신고2를 동시에 `actioned` → 하나 성공, 하나 409, 교착 예외 없음 |
| 조치하면 같은 글의 다른 open 신고도 닫힘 | DB 통합 | `ReportDatabaseIT.actionClosesOtherOpenReports` |
| 없는 신고 404, 처리된 신고 409(`state` 속성), PATCH에 `open` 전송은 400, 목록 GET `state=open`은 여전히 200 | 웹 | `AdminCommunityControllerTest`(기존 404 테스트와 `reportsFilterByStateAndValidateIt`는 그대로 + PATCH `open` 400 테스트 추가) |
| 작성자 수정과 운영자 숨김이 겹쳐도 숨김 유지 | DB 통합 | `ReportDatabaseIT.authorEditDoesNotUnhide`: 작성자 트랜잭션이 글을 읽은 뒤 대기 → 운영자 숨김 커밋 → 작성자 수정 커밋 → `hidden=true` |
| 기존 신고는 `missing`, 새 신고는 글 수정·숨김 뒤에도 접수 당시 제목·본문·레시피·사진 ID | DB 통합 · 웹 | `ReportDatabaseIT.snapshotSurvivesEditAndHide`, 상세 웹 테스트 |
| 90일 지난 처리 신고의 스냅샷이 비워지고 `purged` | DB 통합 | `ReportDatabaseIT.purgeAfterRetention` |
| 스냅샷이 가리키는 `pending` 사진은 정리되지 않음 | DB 통합 | `MediaDatabaseIT.snapshotPhotoIsKept` |
| 관리자 사진 API: 숨긴 글 사진도 200 + `no-store`, 일반 사용자 403 | 웹 | `AdminMediaControllerTest` |

**완료 기준:** 위 테스트가 CI에서 실행·통과. 발표용 증거로 `concurrentDecisionsOnSameReport` 결과를 남긴다.

## 8. 검증 결과

- 2026-12-08 · [구현 커밋 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/48001060278)에서 프런트엔드 검사와 백엔드 테스트 단계가 통과했다. [DB 통합 테스트 건너뜀 검사](https://github.com/yuki-croft/koktelo-v2/actions/runs/48001060278/job/147255990609#step:7:1)에서 9개 테스트 클래스, 테스트 30개, 건너뜀 0을 확인했다.
- [`ReportDatabaseIT.concurrentDecisionsOnSameReport` 실행](https://github.com/yuki-croft/koktelo-v2/actions/runs/48001060278/job/147255990609#step:6:1): 먼저 커밋한 `dismissed` 결정만 남았다. 뒤이은 `actioned`는 `REPORT_ALREADY_HANDLED`(409, `state=dismissed`)였고 글은 공개 상태를 유지했다.
- 목록 GET의 `state=open`(200)과 결정 PATCH의 `state=open`(400)을 웹 테스트에서 확인했다.
- 수동 점검 항목 없음. [PR 최신 검사](https://github.com/yuki-croft/koktelo-v2/pull/5/checks)에서 검증 결과 기록 커밋의 검사도 볼 수 있다.
