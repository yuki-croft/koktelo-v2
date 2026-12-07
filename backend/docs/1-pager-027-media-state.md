# 1-Pager 027: 사진 상태와 공개 규칙

- 작성일: 2026-12-07
- 상태: 완료(수동 점검 대기)
- 근거: 재점검 19 · 20 · 21 · 22, 기획 리뷰 1. [인계서](../../재점검-구현-인계서.md)
- 브랜치: `fix/027-media-state` · 마이그레이션 `V19__media_state.sql` · 선행 026

## 1. 문제

| 번호 | 현상 | 원인 |
|---|---|---|
| 19 | 어느 글에도 붙지 않은 사진이 누구에게나 보이고, ID가 연속 숫자라 차례로 열어 볼 수 있음 | `MediaStore.VISIBLE`이 "숨김·삭제 글에 붙은 사진만 제외"라서 미첨부 사진이 통과한다 |
| 22 | 같은 사진을 공개 글과 숨긴 글에 쓰면 공개 글에서도 사진이 사라짐 | 첨부 때 소유자만 확인하고 여러 글 재사용을 막지 않는다 |
| 21 | 정리 중 실패하면 GridFS 원본이 영구히 남고, 첨부와 정리가 겹치면 글에서 사진이 빠질 수 있음 | PG 행을 먼저 지운 뒤 GridFS를 지운다. 행이 없으면 다시 찾을 키가 없다. 첨부 여부를 `posts` 조회로 판단한다 |
| 20 | 숨긴 글의 사진이 브라우저·CDN에 하루 동안 남음 | `Cache-Control: public, max-age=86400` |

**리뷰 1이 지적한 함정:** GridFS를 먼저 지우는 순서로 바꾸기만 하면, 정리가 대상을 고른 뒤 글 저장이 같은 사진을 붙였을 때 원본이 사라진다. 그래서 "글에 붙었는지"를 `media` 행 자신의 상태 열로 옮기고, 첨부와 정리가 **같은 행을 조건부로** 바꾸게 한다.

## 2. 상태

| 상태 | 뜻 | 들어오는 경우 | 나가는 경우 |
|---|---|---|---|
| `pending` | 올렸지만 글에 붙지 않음 | 업로드(기본값), 글에서 사진을 떼거나 바꿈 | 첨부 → `attached`, 정리 선점 → `deleting` |
| `attached` | 글 하나에 붙음 | 글 저장(**`pending`에서만**) | 글에서 떼거나 바꿈 → `pending` |
| `deleting` | 정리 작업이 선점함 | 정리(**`pending`이 된 지 24시간 지난 것만**) | GridFS 삭제 후 행 삭제 |

- 글을 **삭제·숨김**해도 사진은 `attached`로 둔다(공개 조회만 막힘, 신고 증거로 필요).
- 첨부(`pending→attached`)와 선점(`pending→deleting`)은 같은 행의 `state='pending'` 조건으로 바꾸므로 **둘 중 하나만 성공한다.**

## 3. 설계

### 3-1. 마이그레이션 `V19__media_state.sql`

```sql
-- 1-Pager 027: 사진 상태(pending · attached · deleting)와 첨부 유일성.
-- 배포 전 운영 DB에서 다음 조회가 0행인지 확인한다(같은 사진을 여러 글이 씀). 0행이 아니면 아래 유니크 인덱스가 실패한다.
--   SELECT image_media_id, count(*) FROM koktelo.posts
--   WHERE image_media_id IS NOT NULL GROUP BY image_media_id HAVING count(*) > 1;

ALTER TABLE koktelo.media
    ADD COLUMN state            VARCHAR(16) NOT NULL DEFAULT 'pending',
    ADD COLUMN state_changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD CONSTRAINT ck_media_state CHECK (state IN ('pending', 'attached', 'deleting'));

-- 글이 참조하는 사진은 attached, 나머지는 올린 시각부터 24시간 유예
UPDATE koktelo.media m
SET state = CASE WHEN EXISTS (SELECT 1 FROM koktelo.posts p WHERE p.image_media_id = m.id)
                 THEN 'attached' ELSE 'pending' END,
    state_changed_at = m.created_at;

CREATE UNIQUE INDEX uk_posts_image_media ON koktelo.posts (image_media_id) WHERE image_media_id IS NOT NULL;
CREATE INDEX idx_media_cleanup ON koktelo.media (state, state_changed_at) WHERE state <> 'attached';
```

### 3-2. `MediaStore` (`backend/src/main/java/com/koktelo/media/MediaStore.java`)

`orphans`, `deleteIfOrphan`, `Orphan`을 지우고 아래로 바꾼다. `insert`는 그대로(기본값 `pending`).

```java
/** 공개 조회: 공개 중인 글에 붙은 사진만. 미첨부 · 숨김 · 삭제 글의 사진은 404. */
private static final String VISIBLE = """
        SELECT m.storage_key, m.content_type FROM koktelo.media m
        WHERE m.id = :id AND m.state = 'attached'
          AND EXISTS (SELECT 1 FROM koktelo.posts p
                      WHERE p.image_media_id = m.id AND NOT p.hidden AND p.deleted_at IS NULL)
        """;

/** 관리자 조회(1-Pager 028이 쓴다): 정리 중이 아닌 사진이면 상태와 관계없이. */
public Optional<Visible> findForAdmin(Long id)
    // SELECT storage_key, content_type FROM koktelo.media WHERE id = :id AND state <> 'deleting'

/** 글에 붙인다. 내가 올렸고 아직 어디에도 붙지 않은(pending) 사진만. */
public boolean attach(Long mediaId, Long uploaderId, Instant now)
    // UPDATE koktelo.media SET state = 'attached', state_changed_at = :now
    // WHERE id = :id AND uploader_id = :uploader AND state = 'pending'

/** 글에서 뗀다. 24시간 뒤 정리 대상이 된다. */
public void detach(Long mediaId, Instant now)
    // UPDATE koktelo.media SET state = 'pending', state_changed_at = :now
    // WHERE id = :id AND state = 'attached'

/**
 * 정리 대상을 선점한다(자동 커밋되는 한 문장). 24시간 넘게 pending이거나, 선점 뒤 1시간 넘게 남은 deleting(지난 정리가 실패함).
 * 잠긴 행(첨부 중)은 건너뛴다.
 */
public List<Claimed> claimForCleanup(Instant pendingBefore, Instant deletingBefore, Instant now, int limit)
```

`claimForCleanup` SQL:

```sql
UPDATE koktelo.media m SET state = 'deleting', state_changed_at = :now
WHERE m.id IN (
        SELECT c.id FROM koktelo.media c
        WHERE (c.state = 'pending'  AND c.state_changed_at < :pendingBefore)
           OR (c.state = 'deleting' AND c.state_changed_at < :deletingBefore)
        ORDER BY c.state_changed_at
        LIMIT :limit
        FOR UPDATE SKIP LOCKED)
  AND m.state IN ('pending', 'deleting')
RETURNING m.id, m.storage_key
```

```java
/** 선점한 행만 지운다. */
public boolean deleteClaimed(Long id)
    // DELETE FROM koktelo.media WHERE id = :id AND state = 'deleting'

public record Claimed(Long id, String storageKey) {}
```

> 028이 이 SQL의 안쪽 `WHERE`에 `AND NOT EXISTS (SELECT 1 FROM koktelo.reports r WHERE r.snapshot_media_id = c.id)`를 더한다. 027에서는 넣지 않는다(열이 아직 없음).

### 3-3. `MediaService`

`Clock`을 주입하고 다음을 추가한다.

```java
/** 글에 사진을 붙인다. 내 사진이 아니거나, 이미 다른 글에 붙었거나, 정리 중이면 MEDIA_INVALID. */
public void attachToPost(Long mediaId, Long uploaderId) {
    if (!store.attach(mediaId, uploaderId, clock.instant())) {
        throw new ApiException(ErrorCode.MEDIA_INVALID);
    }
}

public void detachFromPost(Long mediaId) {
    store.detach(mediaId, clock.instant());
}

/** 관리자 열람(028). 없으면 NOT_FOUND. */
public Opened openForAdmin(Long mediaId) { ...findForAdmin + storage.open, open()과 같은 방식... }
```

### 3-4. 글 작성·수정 (`PostCommandService`, `PostInputResolver`)

- `PostInputResolver.content(PostInput input, Long authorId)` → `content(PostInput input)`. 소유자 검사(`viewerQuery.mediaOwnedBy`)를 지운다. 첨부 UPDATE가 소유자와 상태를 함께 확인한다.
- `PostViewerQuery.mediaOwnedBy`를 지운다(다른 사용처 없음).
- `PostCommandService`에 `MediaService`를 주입한다. 클래스가 `@Transactional`이므로 첨부 UPDATE도 글 저장과 같은 트랜잭션이다(실패하면 함께 롤백).

```java
public Long create(Long userId, PostInput input) {
    ...게시판 확인, recipe 해석은 그대로...
    PostContent content = resolver.content(input);
    if (content.imageMediaId() != null) {
        media.attachToPost(content.imageMediaId(), userId);   // 글 저장보다 먼저: 실패하면 아무것도 저장하지 않음
    }
    Post post = postRepository.save(Post.write(board, authors.reference(userId), content, authors.now()));
    ...이하 그대로...
}

public Long update(Long userId, Long postId, PostInput input) {
    Post post = ownedVisible(userId, postId);
    ...게시판 불변 확인, recipe 해석은 그대로...
    PostContent content = resolver.content(input);
    Long previous = post.getImageMediaId();
    Long next = content.imageMediaId();
    if (!Objects.equals(previous, next)) {
        if (next != null) {
            media.attachToPost(next, userId);
        }
        if (previous != null) {
            media.detachFromPost(previous);
        }
    }
    post.edit(content, authors.now());
    ...이하 그대로...
}
```

- 사진을 그대로 두는 수정(화면은 `original.imageMediaId`를 다시 보냄)은 `previous == next`라서 첨부를 다시 시도하지 않는다.
- 글 삭제(`delete`)는 사진 상태를 바꾸지 않는다.
- `PostContent`의 필드 이름이 `imageMediaId`가 아니면 실제 이름을 쓴다.

### 3-5. 시연 사진 (`DemoPhotoStore.attach`)

`@Transactional`을 붙이고, `posts` 갱신이 성공했을 때 같은 트랜잭션에서 사진을 `attached`로 바꾼다.

```java
if (updated > 0) {
    jdbc.update("UPDATE koktelo.media SET state = 'attached', state_changed_at = now() WHERE id = :media", params);
    jdbc.update("UPDATE koktelo.cocktails SET image_url = ... (기존)", params);
}
```

### 3-6. 정리 작업 (`MediaCleanup`)

```java
static final Duration GRACE = Duration.ofHours(24);
static final Duration STALE_CLAIM = Duration.ofHours(1);
static final int BATCH = 50;   // 패키지 전용으로 둔다. 다른 패키지는 BATCH를 몰라도 되게 반복을 이 클래스가 맡는다

@Scheduled(...기존 그대로...)
public void scheduledSweep() { sweep(); }

/** 한 묶음(최대 BATCH장)만 정리하고 지운 장 수를 돌려준다. */
public int sweep() {
    return sweepRounds(1);
}

/**
 * 최대 rounds 묶음을 정리하고 지운 장 수를 돌려준다. 일일 정리(DailyHousekeeping)가 부른다.
 * 한 묶음에서 **선점한** 장 수가 BATCH보다 적으면 남은 대상이 없으므로 멈춘다(지운 장 수로 판단하지 않는다:
 * 삭제 실패가 섞이면 대상이 남았는데도 멈추게 된다).
 * 실패한 행은 deleting + 방금 시각이라 STALE_CLAIM(1시간) 전에는 다시 선점되지 않으므로 같은 실행 안에서 반복되지 않는다.
 * @Transactional을 붙이지 않는다(선점이 먼저 커밋돼야 함).
 */
public int sweepRounds(int rounds) {
    if (!enabled) return 0;
    int removed = 0;
    for (int round = 0; round < rounds; round++) {
        Instant now = clock.instant();
        List<MediaStore.Claimed> claimed =
                store.claimForCleanup(now.minus(GRACE), now.minus(STALE_CLAIM), now, BATCH);
        for (MediaStore.Claimed item : claimed) {
            if (deleteOne(item)) removed++;
        }
        if (claimed.size() < BATCH) break;
    }
    if (removed > 0) log.info("event=media.cleanup removed={}", removed);
    return removed;
}

private boolean deleteOne(MediaStore.Claimed claimed) {
    try {
        storage.delete(claimed.storageKey());     // 1) 원본 먼저. 없는 파일은 성공으로 본다
        return store.deleteClaimed(claimed.id()); // 2) 그다음 행
    } catch (RuntimeException exception) {
        // 행이 deleting으로 남아 1시간 뒤 다시 선점된다
        log.warn("event=media.cleanup_failed mediaId={} type={}", claimed.id(), exception.getClass().getName());
        return false;
    }
}
```

- `sweep()`과 `sweepRounds(int)`는 `public`이다(다른 패키지의 `DailyHousekeeping`이 부른다). `BATCH`·`GRACE`·`STALE_CLAIM`은 공개하지 않는다.
- `GridFsPhotoStorage.delete`가 없는 파일에 예외를 던지면 "없음은 성공"이 되도록 고친다.
- 클래스 주석을 새 순서(선점 → 원본 → 행)로 고친다.

### 3-7. 캐시 (`MediaController.show`)

```java
static final Duration CACHE = Duration.ofMinutes(5);
...
.cacheControl(CacheControl.maxAge(CACHE).cachePrivate())
```

- ETag는 그대로 둔다. 재검증 요청도 서비스 조회를 거치므로 숨긴 사진은 304가 아니라 404가 된다.
- 효과: **원본 서버는 즉시, 이미 받은 브라우저는 최대 5분 뒤** 숨김이 반영된다. 이미 내려받은 파일은 회수할 수 없다. 클래스 주석과 `frontend/API-CONTRACT.md`의 사진 조회 항목에 이 문장을 적는다.

### 3-8. 일일 정리 (`DailyHousekeeping`)

컨테이너가 쉬는 동안 `@Scheduled`가 돌지 않으므로(deploy-vercel.md), 하루 2번 오는 `board-review` 크론에 정리를 붙인다.

새 파일 `backend/src/main/java/com/koktelo/common/jobs/DailyHousekeeping.java`:

```java
/** 크론(board-review)이 부르는 정리 묶음(1-Pager 027). 단계마다 실패를 따로 잡아 다음 단계는 계속한다. */
@Component
public class DailyHousekeeping {

    static final int MEDIA_ROUNDS = 4;   // 한 번에 최대 200장

    private final MediaCleanup media;
    private final RateLimiter rateLimiter;

    public Summary run() {
        int mediaRemoved = step("media", () -> media.sweepRounds(MEDIA_ROUNDS));
        int rateLimitRows = step("rate_limit", rateLimiter::cleanup);
        return new Summary(mediaRemoved, rateLimitRows);
    }

    private int step(String name, IntSupplier work) {
        try {
            return work.getAsInt();
        } catch (RuntimeException exception) {
            log.warn("event=housekeeping.step_failed step={} type={}", name, exception.getClass().getName());
            return -1;
        }
    }

    public record Summary(int mediaRemoved, int rateLimitRows) {}
}
```

- `RateLimiter.cleanup()`이 `void`면 지운 행 수를 `int`로 돌려주게 바꾼다(`@Scheduled` 메서드는 `void`여야 하므로 027의 `MediaCleanup`처럼 `scheduledCleanup()`을 따로 둔다).
- `BoardReviewJobController.run`: 인증 확인 직후, 기존 점검 **전에** `housekeeping.run()`을 부르고 결과를 `JobResult`에 `housekeeping` 필드로 더한다(정리는 빠르고 예외를 던지지 않으므로 AI 점검 실패와 무관하게 실행된다).
- 028은 `snapshotsPurged`, 029는 `tokensRemoved` 단계를 `Summary`에 더한다.

## 4. 바꿀 파일

| 파일 | 변경 |
|---|---|
| `backend/src/main/resources/db/migration/V19__media_state.sql` | 새 파일 |
| `media/MediaStore.java` | VISIBLE, attach, detach, claim, deleteClaimed, findForAdmin |
| `media/MediaService.java` | Clock 주입, attachToPost, detachFromPost, openForAdmin |
| `media/MediaCleanup.java` | 선점 → 원본 → 행, `int sweep()`, `int sweepRounds(int)` |
| `media/MediaController.java` | `private, max-age=300` |
| `media/DemoPhotoStore.java` | `@Transactional`, 사진 attached |
| `media/GridFsPhotoStorage.java` | 없는 파일 삭제를 성공으로(필요할 때만) |
| `community/service/PostInputResolver.java` | 소유자 검사 제거, `content(input)` |
| `community/service/PostCommandService.java` | 첨부·분리 |
| `community/repository/PostViewerQuery.java` | `mediaOwnedBy` 제거 |
| `common/ratelimit/RateLimiter.java` | `int cleanup()` + `scheduledCleanup()` |
| `common/jobs/DailyHousekeeping.java` | 새 파일 |
| `community/censor/BoardReviewJobController.java` | 정리 호출, `JobResult.housekeeping` |
| `frontend/API-CONTRACT.md` | 사진 조회 공개 조건·캐시, 첨부 실패 조건(`MEDIA_INVALID`), board-review 응답 |
| 기존 테스트 | `PostInputResolverTest`·`MediaCleanupTest`·`BoardReviewJobControllerTest`를 새 시그니처에 맞춤 |
| `backend/src/test/java/com/koktelo/media/MediaControllerTest.java` | **새 파일**(지금은 없음). 단위 테스트: `MediaService`를 mock으로 주입하고 `show(id)`를 직접 불러 `getHeaders().getCacheControl()`이 `max-age=300, private`인지 확인. 스프링 컨텍스트를 띄우지 않는다 |

## 5. 하지 말 것

- 정리에서 GridFS를 지우기 **전에** `media` 행을 지우지 않는다(키를 잃는다).
- 첨부 여부를 `posts`를 조회해서 판단하지 않는다. 판단 근거는 `media.state` 하나다.
- 글 삭제·숨김 때 사진을 `pending`으로 돌리지 않는다.
- 프런트 업로드 흐름은 바꾸지 않는다(화면은 이미 저장 직전에 올리고 바로 붙인다).

## 6. 검증

| 검증 | 방법 | 테스트 |
|---|---|---|
| 미첨부(`pending`)·공개 글·숨김 글·삭제 글 사진의 공개 조회 결과가 각각 없음·있음·없음·없음 | DB 통합 | `MediaDatabaseIT.visibilityFollowsPostState` |
| 첨부와 정리 선점이 겹치면 하나만 성공 | DB 통합(두 트랜잭션) | `MediaDatabaseIT.attachAndClaimRace`: ① 사진의 `state_changed_at`을 25시간 전으로 바꿈 ② 스레드 A가 트랜잭션 안에서 `attach` 후 래치로 대기(커밋 전) ③ 스레드 B가 `claimForCleanup` → 0건(SKIP LOCKED) ④ A 커밋 → 다시 선점 → 0건(attached) ⑤ 반대 순서: 선점 커밋 후 `attach` → false |
| 같은 사진을 두 번째 글에 붙이면 `MEDIA_INVALID` | DB 통합 | `MediaDatabaseIT.mediaAttachesToOnePostOnly` |
| 사진을 바꾸면 이전 사진이 `pending`, 그대로 두는 수정은 오류 없음 | DB 통합 | `MediaDatabaseIT.replacingPhotoDetachesPrevious` |
| GridFS 삭제가 한 번 실패해도 다음 정리에서 끝남 | 단위 + DB 통합 | `MediaCleanupTest`: 가짜 저장소가 첫 호출에 예외 → `deleteClaimed` 미호출. `MediaDatabaseIT.staleClaimIsRetried`: `deleting` + 2시간 전 행이 다시 선점됨 |
| 묶음 반복은 선점 수가 BATCH 미만이면 멈추고, 삭제 실패가 섞여도 다음 묶음으로 넘어감 | 단위 | `MediaCleanupTest.sweepRoundsStopsWhenClaimIsShort`: 가짜 `MediaStore`가 1회차 50건(그중 1건 삭제 실패)·2회차 3건 → `sweepRounds(4)`가 52를 돌려주고 `claimForCleanup`은 2번만 호출 |
| 응답 캐시 헤더가 `max-age=300, private` | 단위 | `MediaControllerTest`(새 파일) |
| 크론 호출이 정리를 실행하고 결과에 포함 | 웹 | `BoardReviewJobControllerTest` |

**완료 기준:** 위 테스트가 CI에서 실행·통과. 발표용 증거로 `attachAndClaimRace` 결과를 남긴다.

## 7. 검증 결과

- 2026-12-08 · [구현 커밋의 CI](https://github.com/yuki-croft/koktelo-v2/actions/runs/47949316487)에서 `backend`·`frontend` 통과. DB 통합 테스트 23개 실행, 건너뜀 0개.
- `MediaDatabaseIT.attachAndClaimRace`가 첨부가 먼저 행을 잡은 경우와 정리 선점이 먼저 끝난 경우를 PostgreSQL에서 검증했다.
- 운영 DB 중복 사진 조회는 대기 중이다. 병합 전에 §3-1의 조회 결과가 0행인지 사용자가 확인한다.
