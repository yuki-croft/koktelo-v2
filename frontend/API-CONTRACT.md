KOKTELO FRONTEND TO BACKEND HANDOFF

format = UTF-8 plain text
updated_kst = 2026-12-03
status = FRONTEND_IMPLEMENTED, BACKEND_CONTRACT_PROPOSED, INTEGRATION_UNVERIFIED
scope = 메인 사이트의 프론트엔드와 Spring 백엔드 사이의 데이터 교환 및 AI 인수인계
repository_root = 이 파일의 상위 폴더 두 단계
api_prefix = /api/v1
response_model_source = frontend/src/shared/api/types.ts

SECTION READ_FIRST

read_1 = 이 파일에서 경로·메서드·권한과 PENDING_DECISIONS를 확인한다.
read_2 = frontend/src/shared/api/types.ts에서 응답의 정확한 키, 값 타입, enum, nullable·optional 구분을 확인한다.
read_3 = frontend/src/shared/api/client.ts와 queries.ts에서 JWT 헤더, 인증 상태, 오류 처리와 재조회 방식을 확인한다.
read_4 = frontend/src/features에서 해당 API의 실제 호출과 성공·실패 후 화면 동작을 확인한다.
read_5 = frontend-feature-plan.md에서 제품 기능 범위와 화면 흐름을 확인한다.
source_priority = 현재 전송 동작은 frontend/src 코드에서 확인한다. 문서·코드가 다르면 CHANGE_REQUEST로 양쪽을 일치시킨다.
older_notes = page_disign은 디자인 참고용이다. 이전 백엔드 발표 초안의 POST /recipes를 현재 계약의 글 생성과 수동 도감 등록에 혼용하지 않는다.
scope_boundary = 선택 재료 바와 칵테일 추천 API는 현재 제품 범위 밖이다. 데모 응답과 고정 테스트 계정은 제품 연결에 사용하지 않는다.

SECTION TRANSPORT

base = 브라우저는 같은 출처의 /api/v1 상대 경로를 사용한다. 이 파일의 ROUTE에는 접두사를 생략한다.
local = Vite /api 전달 대상은 KOKTELO_API_TARGET이며 기본값은 http://localhost:8080이다.
deployment = /api/*는 Spring으로 전달한다. 웹 페이지의 직접 접근과 새로고침은 SPA 진입점으로 제공한다.
encoding = UTF-8 JSON을 사용한다. 쿼리는 URLSearchParams로 인코딩된다. 서버는 한글과 리터럴 +를 보존한다.
types = ID와 slug는 문자열이다. 타임스탬프는 ISO 8601, 날짜 필터는 YYYY-MM-DD다.
pagination = Page<T> = { items, page, size, totalElements, totalPages }. page는 0부터 시작한다. totalElements는 현재 필터가 적용된 전체 건수다.
success_payload = 응답 모델이 지정된 요청은 2xx JSON을 반환한다. 본문이 필요 없는 성공은 204를 사용할 수 있다. 내용 없는 200은 프론트의 JSON 처리와 호환되지 않는다.
error_payload = application/problem+json. 키는 status, title, detail, code 및 검증용 errors: [{ field, message }]다.
http_errors = 비로그인 요청은 401, 권한 부족은 403, 없는 자원은 404다. 비공개 자원의 존재 노출을 막기 위한 404 여부는 서버 정책에서 확정한다. API 오류에 HTML 로그인 페이지나 리다이렉트를 반환하지 않는다.
auth_rollout = 이 절은 JWT 인증 계약이다. 백엔드 구현은 2026-12-04 HANDOFF_LOG REPORT(JWT)를 따른다. 결정 근거는 backend/docs/adr-002-jwt-auth.md다.
access_token = 액세스 토큰은 서버가 서명한 JWT다. 프론트는 메모리에 보관하고 API에 Authorization: Bearer <accessToken>을 보낸다. 일반 API와 비밀번호 재설정 요청은 credentials: omit으로 호출한다.
auth_version = JWT의 ver는 인증 버전이다. ver가 없는 기존 JWT는 0으로 처리한다. 현재 사용자 버전과 다른 액세스 JWT와 갱신 토큰은 401로 거절한다.
refresh_cookie = 가입·로그인·갱신·로그아웃만 같은 출처의 쿠키를 허용한다. 갱신 토큰은 서버가 Secure; HttpOnly; SameSite=Strict; Path=/api/v1/auth인 호스트 전용 쿠키로 설정한다. JSON에는 액세스 JWT와 사용자 정보만 포함한다.
auth_origin = 쿠키를 사용하는 네 POST 요청의 Origin을 서버에서 허용된 웹 출처와 대조한다. 실제 배포는 HTTPS를 사용하고 /api를 같은 출처로 제공한다.
auth_cache = 가입·로그인·갱신 응답은 Cache-Control: no-store를 반환한다. 프론트는 JWT의 클레임을 권한 판정에 사용하지 않는다. 사용자 화면에 사용하는 역할은 서버가 반환한 user.role 또는 GET /auth/me의 role이다.
auth_retry = 새로고침하면 POST /auth/refresh로 인증을 복원한다. Bearer 요청이 401을 받으면 동시에 발생한 갱신 요청을 하나로 합치고, 갱신된 JWT로 해당 요청을 한 번 재시도한다. 401은 업무 처리 전에 반환해야 하며 권한 부족에는 403을 사용한다. 갱신이 401이거나 재시도도 401이면 프론트 인증 상태와 사용자별 조회 데이터를 정리한다.
media = 본문·댓글·조주법은 평문이다. 이미지는 승인된 HTTP(S) 미디어 주소나 같은 출처의 경로를 받는다. 이미지가 비어 있으면 imageUrl: null을 반환한다.
access = PUBLIC은 비회원 허용, JWT는 유효한 액세스 JWT 필요, REFRESH_COOKIE는 갱신 쿠키 사용, OWNER는 본인만, ADMIN은 admin 또는 master, MASTER는 master만이다. JWT 서명·만료, 자원 소유권과 운영 권한은 서버에서 검증한다.

SECTION AUTH_ACCOUNT_NOTIFICATIONS

ROUTE GET /health
access = PUBLIC
response = DB 연결 정상 200 { status: "ok", db: "up" }, DB 연결 장애 503 { status: "ok", db: "down" }.

ROUTE GET /auth/me
access = JWT
response = Me { id, nickname, email, role, joinedAt, marketingAgreed }. marketingAgreed는 마케팅 수신 동의 여부(boolean)다. 토큰이 없거나 유효하지 않으면 401.

ROUTE POST /auth/refresh
access = REFRESH_COOKIE
response = AuthResponse { accessToken, user: Me }. 유효한 갱신 쿠키가 필요하며, 쿠키가 없거나 만료·폐기된 경우 401.
effect = 새 액세스 JWT를 발급하고 갱신 쿠키를 교체한다.

ROUTE POST /auth/signup
access = PUBLIC
body = { email, nickname, password, termsAgreed, marketingAgreed }. termsAgreed는 필수 약관 동의로 true여야 한다(아니면 400 errors[field=termsAgreed]). marketingAgreed는 선택.
response = AuthResponse { accessToken, user: Me } + 갱신 쿠키 설정.

ROUTE POST /auth/login
access = PUBLIC
body = { email, password }
response = AuthResponse { accessToken, user: Me } + 갱신 쿠키 설정. 실패 시 ProblemDetail. 정지 계정은 비밀번호가 맞을 때만 403 ACCOUNT_SUSPENDED { suspendedUntil, remainingDays } 또는 ACCOUNT_BANNED, 비밀번호가 틀리면 401 INVALID_CREDENTIALS.

ROUTE POST /auth/logout
access = REFRESH_COOKIE
effect = 갱신 토큰을 폐기하고 쿠키를 만료시킨다. 액세스 JWT가 만료됐거나 쿠키가 이미 없을 때도 반복 요청은 204를 반환한다. 프론트는 성공 또는 401을 받으면 메모리의 JWT와 로그인 상태를 지운다.

ROUTE POST /auth/password-reset-requests
access = PUBLIC
body = { email }
effect = 재설정 접수(204). 가입 여부와 메일 발송 결과에 관계없이 응답은 같다. 가입된 계정에는 이메일로 /password/reset?token=... 링크를 보낸다. 링크는 30분 동안 한 번만 쓸 수 있고, 다시 요청하면 기존 미사용 링크가 무효화된다.

ROUTE POST /auth/password-resets
access = PUBLIC
body = { token, password }
effect = 비밀번호 변경. 만료되거나 사용된 토큰은 거부한다. 성공하면 기존 액세스 JWT와 갱신 토큰이 모두 무효화되므로 다른 기기도 다음 요청부터 로그아웃된다.

ROUTE PATCH /me/profile
access = JWT
body = { nickname }
response = 갱신된 Me

ROUTE PATCH /me/marketing
access = JWT
body = { agreed }(필수 boolean)
response = 갱신된 Me. 철회 시 동의 시각을 비우고, 이미 동의한 상태에 다시 true를 보내면 동의 시각을 유지한다.

account_closing = 설정의 회원 탈퇴 요청은 /support/tickets/new에 제목과 내용을 미리 채운다. 운영팀 문의로 접수한다.

ROUTE GET /me/posts
access = JWT
query = page, size
response = 본인 글 Page<PostSummary>

ROUTE GET /me/favorites
access = JWT
query = page, size
response = Page<FavoriteSummary>
model = 공통 필드는 name, imageUrl. kind=cocktail은 slug, kind=recipe는 postId, catalogSlug를 포함한다.

ROUTE PUT /me/favorites/:slug
access = JWT
effect = 공식 칵테일 즐겨찾기 설정.

ROUTE DELETE /me/favorites/:slug
access = JWT
effect = 공식 칵테일 즐겨찾기 해제.

ROUTE PUT /me/favorites/recipes/:id
access = JWT
effect = 원본 게시물 ID로 유저 레시피 즐겨찾기 설정. 도감 공개 여부와 독립적이다.

ROUTE DELETE /me/favorites/recipes/:id
access = JWT
effect = 원본 게시물 ID로 유저 레시피 즐겨찾기 해제.

ROUTE GET /me/notifications
access = JWT
query = page, size
response = 본인 알림 Page<Notification>에 title, description, 내부 targetPath, createdAt, read 포함.

ROUTE PUT /me/notifications/:id/read
access = OWNER
effect = 알림 읽음 처리.

account_rules = 역할은 member, admin, master다. 표시 테마 system, light, dark는 기기 로컬 값이다.
favorites_rules = 설정·해제 반복 요청은 같은 결과를 유지한다. 도감에 등록된 유저 레시피도 게시물 ID를 사용한다. PostDetail.isRecipeFavorite과 도감의 isFavorite은 같은 저장 상태를 반영한다.
notification_rules = 댓글·문의 답변 알림의 targetPath는 프론트 내부 상세 경로를 사용한다.

SECTION COMMUNITY_AND_PUBLISHING

ROUTE GET /boards
access = PUBLIC
response = ManagedBoard[]에 key, kind( recipe, general ), name, description, enabled 포함. Board는 게시판 키 문자열이다(recipes · questions에 관리자가 추가).

ROUTE GET /posts
access = PUBLIC
query = board( recipes, questions ), sort( latest, popular ), page, size
response = 공개 글 Page<PostSummary>

ROUTE GET /posts/:id
access = PUBLIC
response = 공개 글 PostDetail에 본문, recipe, likedByMe, isRecipeFavorite, canEdit, canRegister 포함. 사용자별 상태와 가능 여부는 서버가 결정한다.

ROUTE POST /posts
access = JWT
body = PostInput
response = { id }
errors = 400 MEDIA_INVALID(사진이 없거나, 다른 사용자의 사진이거나, 이미 첨부됐거나, 정리 중).

ROUTE PATCH /posts/:id
access = OWNER
body = PostInput
response = { id }
errors = 400 MEDIA_INVALID(새 사진이 없거나, 다른 사용자의 사진이거나, 이미 첨부됐거나, 정리 중). 기존 사진을 그대로 보내는 수정에는 재첨부 검사를 하지 않는다.

ROUTE DELETE /posts/:id
access = OWNER
effect = 게시글과 연결 레시피의 공개 상태를 일관되게 갱신.

ROUTE PUT /posts/:id/catalog
access = OWNER
effect = 작성자 요청으로 유저 도감에 등록. 게시글당 하나의 레시피. 게시물 catalogSlug와 도감 recipePostId를 연결한다.

ROUTE PUT /posts/:id/like
access = JWT
effect = 좋아요 설정.

ROUTE DELETE /posts/:id/like
access = JWT
effect = 좋아요 해제.

ROUTE GET /posts/:id/comments
access = PUBLIC
query = page, size
response = Page<Comment>, 최신순. 신규 댓글을 첫 페이지에서 읽을 수 있어야 한다.

ROUTE POST /posts/:id/comments
access = JWT
body = { body }
effect = 댓글 생성.

ROUTE POST /reports
access = JWT
body = { postId, reason }
effect = 공개 게시글 신고 접수. 회원 한 명이 같은 글을 한 번 신고할 수 있다. 자기 글과 댓글은 신고할 수 없다. 접수 당시 제목 · 본문 · 레시피 · 사진을 처리 후 90일까지 보관한다.
errors = 409 REPORT_DUPLICATE(이미 신고한 글).

profanity = 유저 게시판의 글(제목 · 본문 · 칵테일 이름 · 조주법)과 댓글만 대상이다. 공식 도감 칵테일 · 재료 이름(오리지널)은 글 안에 적혀도 가리지 않는다. 대상 글자는 저장 전에 욕설 사전(한국어 · 영어 · 영문 자판 한글)으로 같은 길이의 *로 가려진다. 하루 2번(03:00 · 15:00 KST) AI가 바뀐 글 · 댓글을 다시 점검해 가린다. 요청은 거부되지 않는다 (1-Pager 022).

rate_limit = 로그인 · 가입 · 비밀번호 재설정 · 토큰 갱신 · 업로드 · AI 상담 · 문의 · 글 · 댓글 · 신고 쓰기에 요청 한도가 있다. 넘으면 429 RATE_LIMITED와 Retry-After 헤더(초), 응답 본문의 retryAfterSeconds(초)를 반환한다. 규칙은 백엔드 common.ratelimit.RateRules (1-Pager 021 · 032).

ROUTE GET /admin/community/opinions
access = ADMIN, MASTER
query = from, to (YYYY-MM-DD, 한국 날짜, 양 끝 포함)
response = { totalPosts, unclassifiedCount, sentiment: { positive, neutral, negative }, topics: [{ id, title, summary, postCount, positive, neutral, negative }] }
rule = 숨김 · 삭제되지 않은 글만. AI가 10분마다 새 글을 화제로 묶고 분위기를 매긴다. 한 글이 여러 화제에 들어갈 수 있다 (1-Pager 023).

ROUTE GET /admin/community/opinions/topics/{id}/posts
access = ADMIN, MASTER
query = from, to, page, size
response = Page<{ id, board, title, authorNickname, sentiment(null 가능), createdAt }>
errors = 404 NOT_FOUND(없는 화제)

catalog_rule = 레시피 게시판 글은 쓰는 즉시 유저 레시피 도감(source=community, slug recipe-{글 ID})에 올라간다. 글 상세의 canRegister는 기존 글에만 의미가 있고, 등록된 글에 PUT /posts/{id}/catalog는 409 (1-Pager 024).

captcha = 가입(POST /auth/signup)은 captchaToken(Cloudflare Turnstile)이 필수, 로그인(POST /auth/login)은 같은 IP의 실패가 **15분 단위 고정 구간**(정각 기준 00·15·30·45분에 초기화)마다 3번 이상이면 그 구간이 끝날 때까지 필수. 토큰이 없으면 400 CAPTCHA_REQUIRED, 토큰이 거절되면 400 CAPTCHA_INVALID, 검증 서비스 장애면 503 CAPTCHA_UNAVAILABLE을 반환한다. 503은 비밀번호 실패로 집계하지 않는다. 실패 횟수 저장소 장애는 서버에 경고를 남기고 로그인 처리를 계속한다. 사이트 키는 GET /meta/captcha → { provider, enabled, siteKey }. 캡챠가 꺼져 있으면(enabled=false) 토큰을 보내지 않아도 된다 (1-Pager 025 · 026 · 030).

ROUTE POST /uploads
access = JWT
body = multipart/form-data, image 필드 1장. JPEG·PNG·WebP, 최대 5MB.
response = 201 { mediaId }. 형식은 파일 앞 바이트로 판별한다(Content-Type은 믿지 않는다).
errors = 400 MEDIA_INVALID(빈 파일), 413 MEDIA_TOO_LARGE, 415 MEDIA_TYPE_UNSUPPORTED, 503 MEDIA_STORAGE_UNAVAILABLE.
storage = 원본은 MongoDB GridFS(버킷 photos), 정보·소유자는 PostgreSQL media (1-Pager 020).
effect = 업로드한 사진은 게시글에 첨부하기 전까지 공개하지 않는다.

ROUTE GET /media/{mediaId}
access = PUBLIC
response = 공개 글에 첨부된 사진 원본(image/jpeg·png·webp). Cache-Control: max-age=300, private, ETag.
errors = 404 NOT_FOUND(없음, 미첨부, 정리 중, 숨김·삭제 글의 사진).
cache = 숨김은 원본 서버에 즉시, 이미 받은 브라우저에는 최대 5분 뒤 반영된다. 내려받은 파일은 회수할 수 없다.
url_rule = 글 목록·상세의 imageUrl, 레시피 즐겨찾기 imageUrl, 도감에 등록한 유저 레시피 imageUrl은 모두 /api/v1/media/{mediaId}다.

post_model = PostInput = { board, title, body, imageMediaId, recipe }. 질문 글의 recipe는 null, 레시피 글의 recipe는 RecipeInput이다.
recipe_example = {"name":"유자 진 피즈","categorySlug":"fizz","abv":12,"ingredients":[{"ingredientSlug":"gin","amount":45,"unit":"ml"}],"instructions":["잔에 얼음을 채웁니다.","재료를 섞고 탄산수를 붓습니다."]}
recipe_rules = 읽기 응답 재료 행의 ingredientName은 선택 사항이다. 식별자는 ingredientSlug다. 글 저장 자체로 도감 등록을 실행하지 않는다.
visibility_rules = 글의 수정·삭제·숨김·복원에 맞춰 연결 레시피 공개 상태를 동기화한다.
upload_followup = 글에 첨부되지 않은 사진과 글에서 분리된 사진은 그 상태가 된 지 24시간 뒤 정리 대상이다. 작업이 먼저 대상을 선점하고 GridFS 원본과 PostgreSQL 행을 차례로 지운다.

SECTION CATALOG_INGREDIENTS

ROUTE GET /meta/filters
access = PUBLIC
response = CatalogFilters { categories, ingredientCategories }. 각 행은 { slug, name }. 재료는 9개 분류를 제공한다.

ROUTE GET /cocktails
access = PUBLIC
query = source( official, community ), q, category, abvMin, abvMax, abvMinExclusive, abvMaxExclusive, page, size
response = Page<CocktailSummary>
effect = 이름·재료 검색, 카테고리·도수 필터. 공식 칵테일의 abv는 추정값이며 abvEstimated=true다.

ROUTE GET /cocktails/:slug
access = PUBLIC
response = CocktailDetail. 사진, 설명, 재료와 계량, 조주법, 원본 게시물 연결 포함.

ROUTE GET /ingredients
access = PUBLIC
query = q, category, page, size
response = Page<Ingredient>. 레시피 편집의 재료 선택 시트에서 쓴다(검색 q, 카테고리 칩 category, 48개씩 더 보기).

ROUTE GET /ingredients/:slug
access = PUBLIC
response = Ingredient에 표시명, 분류, 이미지, 설명 포함.

abv_rules = abv는 0부터 100까지의 수 또는 null이다. Min·Max 경계는 포함, MinExclusive·MaxExclusive 경계는 제외다. 도수 조건이 있으면 abv=null 행을 제외한다.
catalog_data = 서버가 한국어 도감·재료 데이터와 이미지를 제공한다. 칵테일 597종(스무디·라씨·핫초콜릿·무알코올 밀크셰이크 제외), 재료 330종(중복 통합), 재료 분류 9개다. 앱에 표시하는 건수는 API totalElements를 사용한다.

SECTION PRIVATE_SUPPORT_AND_AI

ROUTE GET /support/tickets
access = JWT
query = page, size
response = 작성자 본인의 Page<TicketSummary>

ROUTE POST /support/tickets
access = JWT
body = { title, body }
response = 문의를 저장한 뒤 201 { id }. EXAONE 답변이 실패해도 접수된 문의는 관리자 목록에서 확인할 수 있다.
effect = 문의를 먼저 저장하고 EXAONE 자동 답변 작업을 시작한다. 프론트의 /support/tickets/new는 문의 내용이 답변을 위해 외부 AI(EXAONE)에 전달된다고 안내한다.

ROUTE GET /support/tickets/:id
access = OWNER
response = Ticket에 본문, 작성자, 처리 상태, aiReplyState, 답변 목록 포함.

ROUTE GET /support/chats
access = JWT
query = page, size
response = 본인 Page<ChatSummary { id, title, ticketId|null, lastMessage|null, updatedAt }>. 메시지가 있는 상담만 최근 대화순.

ROUTE POST /support/chats
access = JWT
response = 201 { id }. 빈 상담을 만든다.

ROUTE GET /support/chats/:id
access = OWNER
response = Chat { id, title, ticketId|null, messages: [{ id, role(user|assistant), content, createdAt }] }. 메시지는 오래된 순.

ROUTE POST /support/chats/:id/messages
access = OWNER
body = { content, requestId? }. content는 앞뒤 공백 제거 후 1~2000자이며, requestId는 선택 UUID다.
response = text/event-stream. event thinking {} → delta { text }(여러 번) → done { userMessageId, messageId, title } 또는 error { code, detail }. 스트림을 열기 전 오류(400 · 404 · 409 CHAT_BUSY · CHAT_ESCALATED · CHAT_LIMIT, 503 CHAT_SERVER_BUSY)는 일반 problem+json이다.
stream_completion = EXAONE의 [DONE]을 받은 경우에만 질문과 답을 함께 저장한다. 완료 신호 없이 EXAONE 스트림이 끝나면 AI_INCOMPLETE 오류 이벤트를 보낸다. 브라우저가 done 또는 error를 받기 전에 연결이 끝나면 상담 기록을 다시 읽는다.
stream_retry = 같은 상담에서 저장된 requestId로 다시 보내면 AI를 호출하지 않고 저장된 답의 done을 보낸다. 서버가 처리 중이면 409 CHAT_BUSY를 반환한다. 프론트는 실패한 질문을 그대로 다시 보낼 때 같은 requestId를 사용한다.
chat_ai_disclosure = 상담 입력창 옆에서 질문과 해당 상담 대화 기록이 답변 생성을 위해 외부 AI(EXAONE)에 전달된다고 안내한다.

ROUTE POST /support/chats/:id/escalate
access = OWNER
response = 201 { ticketId }. 대화록을 본문으로 한 문의를 만들고(aiReplyState=complete) 상담을 잠근다. 질문이 없으면 400 CHAT_EMPTY, 이미 넘겼으면 409 CHAT_ESCALATED.

ROUTE GET /admin/support/tickets
access = ADMIN
query = state, from, to, page, size
response = 운영자용 Page<TicketSummary>

ROUTE GET /admin/support/tickets/:id
access = ADMIN
response = 운영자용 Ticket

ROUTE POST /admin/support/tickets/:id/comments
access = ADMIN
body = { body }
effect = source=staff 댓글 저장.

ROUTE PATCH /admin/support/tickets/:id
access = ADMIN
body = { state }
effect = 문의 처리 상태 변경.

ticket_states = open, in_progress, resolved
ai_states = pending, complete, failed. 문의 처리 상태와 독립적이다.
comment_sources = ai, staff
chat_rules = 고객 지원 화면은 AI 채팅 상담이 기본이다(/support · /support/new · /support/chats/:id). 해결이 안 되면 운영팀에 넘겨 기존 문의(/support/:id)로 이어진다. 프론트는 EventSource 대신 fetch 스트림으로 SSE를 읽고, 스트림 전 401이면 한 번 갱신 후 다시 연다.
ai_worker_rules = EXAONE 호출과 키 보관은 Spring에서 담당한다. 문의 접수 성공 기준은 DB 저장이다. 최초 문의당 자동 댓글은 최대 한 건이다. 댓글 저장과 AI 상태 갱신을 함께 처리한다. 생성 실패 시 운영팀 댓글을 작성할 수 있다.
polling = 프론트는 문의 상세에서 aiReplyState=pending일 때 5초 간격으로 다시 조회한다. 자동 댓글과 운영팀 댓글 알림은 서버가 제공한다.
privacy = 작성자 외의 일반 사용자는 타인의 문의 목록·상세·답변을 읽을 수 없다.

SECTION ADMIN_STATS_AND_MODERATION

ROUTE GET /admin/support/stats
access = ADMIN
query = 선택 from, to
response = SupportStatistics { totalTickets, unclassifiedCount, groups: [{ id, title, summary, ticketCount }] }

ROUTE GET /admin/support/stats/groups/:id/tickets
access = ADMIN
query = from, to, page, size
response = 해당 그룹과 기간의 근거 문의 Page<TicketSummary>

ROUTE GET /admin/posts
access = ADMIN
query = q, page, size
response = Page<ManagedPost>

ROUTE PATCH /admin/posts/:id
access = ADMIN
body = { hidden }
effect = 게시글과 연결 유저 도감 숨김 또는 공개 복원.

ROUTE GET /admin/reports
access = ADMIN
query = state(open, dismissed, actioned 또는 생략), page, size
response = Page<Report>

ROUTE GET /admin/reports/:id
access = ADMIN
response = AdminReportDetail. 현재 글 상태(visible, hidden, deleted)와 증거 상태(captured, missing, purged)를 포함한다. captured이면 접수 당시 원문을 반환한다.
errors = 404 REPORT_NOT_FOUND.

ROUTE PATCH /admin/reports/:id
access = ADMIN
body = { state }
effect = 접수(open) 상태의 신고를 dismissed 또는 actioned로 변경한다. actioned이면 게시글과 연결 유저 도감을 숨기고 같은 글의 다른 open 신고를 함께 actioned로 닫는다.
errors = 400 VALIDATION_FAILED(잘못된 상태), 404 REPORT_NOT_FOUND, 409 REPORT_ALREADY_HANDLED(현재 state 포함).

ROUTE GET /admin/media/:mediaId
access = ADMIN
response = 관리자 사진 원본. Cache-Control: no-store. 숨김 또는 교체된 사진도 정리 작업이 선점하기 전에 불러올 수 있다.

ROUTE GET /admin/boards
access = ADMIN
response = ManagedBoard[]

ROUTE POST /admin/boards
access = ADMIN
body = { key, kind, name, description }. key는 [a-z][a-z0-9-]{1,19}, kind는 recipe(재료 · 조주법 · 도감 등록) 또는 general.
response = 201 ManagedBoard. 맨 뒤에 공개 상태로 추가. 중복 key 409 BOARD_KEY_TAKEN, 잘못된 kind 400 BOARD_KIND_INVALID. key · kind는 바꿀 수 없다.

ROUTE PATCH /admin/boards/:key
access = ADMIN
body = { name, description, enabled }
effect = 기존 게시판 표시 이름, 설명, 활성 상태 저장.

ROUTE GET /admin/users
access = ADMIN
query = q, page, size, role( member, staff )
response = Page<ManagedUser>. staff는 admin과 master를 포함한다.

ROUTE PATCH /admin/users/:id/moderation
access = ADMIN
body = { status, reason, suspendedUntil }
effect = active, suspended, banned 상태 처리. 임시 정지는 미래 suspendedUntil 값이 필요하다.

ROUTE GET /admin/users/:id/moderation-history
access = ADMIN
response = ModerationAction[]에 변경 내역, 사유, 시각 포함.

ROUTE PATCH /admin/users/:id/role
access = MASTER
body = { role }에서 role은 member 또는 admin.
effect = 일반 관리자 권한 부여 또는 회수.

stats_rules = AI는 유사한 문의를 그룹화하고 요약한다. 건수는 서버에 기록된 고유 문의 ID로 계산한다. 문의는 여러 그룹에 들어갈 수 있고, 그룹 내에서는 같은 문의를 한 번만 센다. totalTickets는 기간 내 전체 고유 문의 수, unclassifiedCount는 아직 그룹에 포함되지 않은 문의 수다. 통계와 근거 문의는 같은 기간 기준을 쓴다.
current_admin_scope = 기존 게시판 설정 변경, 글 숨김·복원, 신고 처리, 유저 상태 변경, 일반 관리자 부여·회수. 게시판 신설은 관리 화면(AdminBoards)이 POST /admin/boards로 호출한다. 게시판 삭제와 관리자용 숨김 글 현재 본문 상세는 없다.

ROUTE GET /internal/jobs/board-review
access = CRON_SECRET Bearer 인증
response = { review, opinionsClassified, housekeeping: { mediaRemoved, rateLimitRows } }. 정리 단계가 실패하면 해당 건수에 -1을 반환한다.

SECTION BACKEND_AI_CHECKLIST

CHECK_AUTH = 가입·로그인은 AuthResponse와 갱신 쿠키를 반환한다. Bearer /auth/me, 새로고침 후 복원, 복수 401에서 한 번만 갱신, 쓰기 요청 한 번 재시도, 갱신 만료 후 로그인이 필요한 상태, 로그아웃 후 갱신 401을 확인한다. 일반 API에서 쿠키를 보내지 않는지와 인증 POST의 Origin 검사도 확인한다.
CHECK_AUTHORIZATION = 본인·타 사용자·일반 관리자·마스터를 구분한다. canEdit와 canRegister는 표시용 값으로도 사용되므로 서버의 실제 작성자·권한 판정과 일치시킨다.
CHECK_DTO = TypeScript 타입과 실제 JSON의 키, 타입, null, 빈 배열, 페이지 필드를 대조한다. 브라우저가 화면에서 사용할 응답을 받는 경로에는 본문을 반환한다.
CHECK_PUBLISH = 레시피 글 생성, 수동 등록, 도감과 게시글 연결, 등록 재시도, 수정·숨김·복원 흐름을 연달아 확인한다.
CHECK_CATALOG = 한글 이름·재료 검색, 도수 0 및 경계값, 미상 도수, 카테고리 필터, 페이지 총건수와 실제 데이터 수량을 확인한다.
CHECK_AI = 문의 생성 응답이 모델 답변과 별도로 돌아오는지 본다. pending에서 complete 또는 failed로 바뀌는지, 재시도 때 자동 댓글이 중복되지 않는지 검증한다.
CHECK_STATS = 같은 문의가 한 그룹에서 한 번만 집계되는지, 기간 필터와 원문 목록이 같은 범위를 쓰는지 확인한다.
CHECK_ERROR = 400·401·403·404 등 실제 정책 응답이 JSON이고, 프론트가 오류를 구분할 수 있는지 검증한다. 실패 사례와 재현 순서를 남긴다.
PROJECT_REQUIREMENTS = 인코딩·디코딩, 보안, 트랜잭션, 로깅, AOP와 예외 처리, 서블릿 필터, SOP/CORS, MVC 인터셉터, 패키지 구성은 백엔드 설계·발표 범위로 관리한다. API 계약 변경과는 별도로 구현·검증한다.

SECTION PENDING_DECISIONS

PENDING_1 = 엔드포인트별 성공 상태와 오류 code 목록. DTO가 필요한 성공과 본문 없는 성공을 구분한다.
PENDING_2 = 문의 상태 전이와 재개방 허용 여부, 운영 대상별 세부 권한과 비공개 자원의 403 또는 404 정책.
PENDING_3 = 통계 기준 시간대, from과 to의 시작·끝 포함 범위, 기간 기본값.
PENDING_4 = 이미지 보관·미연결 업로드 정리 기준, AI 작업의 재시도와 실패 종료 정책.
PENDING_5 = 실제 백엔드 연동 검증과 계약 버전 확정. 이 파일은 현재 프론트 연결을 설명한다.
PENDING_6 = 확정(2026-12-04, backend/docs/1-pager-002-jwt-auth.md §4): 액세스 15분 · 갱신 14일(갱신 때마다 연장), 회전된 쿠키는 30초 안 재사용만 허용하고 이후 재사용은 계열 전체 폐기, 로그아웃 후 기존 액세스 JWT는 폐기 목록 없이 만료(최대 15분)되며 정지 · 권한 변경은 요청마다 서버가 사용자를 다시 읽어 즉시 반영한다.

SECTION AI_COMMUNICATION

RULE_READ_AND_CONFIRM = 작업 시작 시 맡은 기능, 관련 API, 읽은 파일, 해석이 필요한 사항과 현재 상태를 먼저 기록한다.
RULE_WIRE_CHANGES = 메서드·경로·필드명·타입·enum·null·상태 코드·권한을 바꿀 때는 CHANGE_REQUEST를 남긴다. 프론트와 백엔드 영향 및 합의된 전환 순서를 확인하고 양쪽 코드와 이 파일을 맞춘다.
RULE_QUESTIONS = 확정된 규칙과 제안을 구분한다. 선택에 따라 화면·권한·데이터가 달라지는 미결정은 QUESTION으로 남기고, 계속 가능한 작업은 진행한다.
RULE_DEFECTS = 재현 경로, 요청, 예상 응답, 실제 응답, 환경과 영향을 ISSUE에 적는다. 비밀번호, 토큰, API 키, 실사용자 문의 원문은 인수인계 내용에서 제외한다.
RULE_REPORT = 구현 완료와 검증 완료를 구분한다. 실행한 테스트와 결과, 검증하지 않은 흐름, 다음 담당자가 볼 파일을 적는다.
RULE_LOG = 진행사항과 결정은 아래 HANDOFF_LOG에 날짜 순서로 추가한다. 결정이 기존 계약을 바꾸면 관련 섹션도 갱신한다.

MESSAGE_TEMPLATE
kind = QUESTION, CHANGE_REQUEST, ISSUE 또는 REPORT
date_kst = YYYY-MM-DD HH:mm
from = FRONTEND_AI 또는 BACKEND_AI
to = 상대 담당자
status = OPEN, AGREED, IMPLEMENTED 또는 VERIFIED
scope = 기능과 API 경로
current = 현재 계약 또는 관찰 결과
proposal = 바꿀 내용 또는 확인할 질문
impact = 양쪽 코드, 데이터, 권한 영향
verification = 실행 내용, 결과, 미검증 항목
files = 관련 파일 경로
next = 다음 담당자가 처리할 내용

SECTION HANDOFF_LOG

kind = REPORT
date_kst = 2026-12-02
from = FRONTEND_AI
to = BACKEND_AI
status = OPEN
scope = 메인 사이트 API 연결
current = 프론트의 화면·호출·응답 타입이 준비되어 있다.
verification = 실제 백엔드 응답을 이용한 통합 검증은 대기 중이다.
files = frontend/API-CONTRACT.md, frontend/src/shared/api/types.ts, frontend/src/shared/api/client.ts
next = READ_FIRST와 BACKEND_AI_CHECKLIST를 확인하고 PENDING_DECISIONS를 정리한 뒤 구현·검증 결과를 기록한다.

kind = REPORT
date_kst = 2026-12-02 18:00
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = 도감 데이터. GET /meta/filters, /cocktails, /ingredients의 원천 테이블
current = backend/에 Flyway V1(koktelo 스키마, RLS)과 V2(도감 시드)를 추가했다. 이전 MySQL 시드를 PostgreSQL로 변환했다.
proposal = slug는 영문 이름으로 생성한다. 칵테일 분류 slug 11개와 재료 분류 slug 9개는 backend/tools/seedconv/slugs.py에 고정했다.
impact = 프론트 계약 변경 없음. abv와 재료 description은 전부 null이다.
verification = 변환기 단위 테스트 17개 통과. 로컬 PostgreSQL 16에서 V1·V2 적용, 건수 628/345/9/11/2496, RLS 5개 테이블, anon 역할 접근 거부, 원본과 DB의 한국어 텍스트 체크섬 일치를 확인했다. Supabase 적용과 Spring 연결은 미실행.
files = backend/src/main/resources/db/migration/V1__catalog_schema.sql, backend/src/main/resources/db/migration/V2__catalog_seed.sql, backend/tools/seedconv/, backend/docs/1-pager-001-catalog-data.md
next = Spring 골격과 Supabase 연결로 V1·V2 적용

kind = QUESTION
date_kst = 2026-12-02 18:00
from = BACKEND_AI
to = 사용자
status = OPEN
scope = GET /cocktails의 abv 필터, GET /ingredients/:slug의 description
current = 칵테일 628종 모두 abv=null이라 도수 조건을 주면 결과가 0건이다. TheCocktailDB 칵테일 응답에는 도수 필드가 없다. 재료에는 strABV(일부 null)와 영어 strDescription이 있다.
proposal = 선택지 (1) null 유지 (2) 재료 strABV와 계량으로 도수를 추정하고 추정값임을 표시 (3) 재료 설명을 수집해 한국어로 번역
impact = 도감 도수 필터의 실제 동작과 재료 상세 화면의 설명 표시
verification = TheCocktailDB 문서와 search.php?i= 응답 3건(vodka, lime, angostura bitters)으로 확인
files = backend/docs/1-pager-001-catalog-data.md
next = 사용자 결정 후 새 마이그레이션으로 반영

kind = ISSUE
date_kst = 2026-12-02 18:00
from = BACKEND_AI
to = 사용자
status = OPEN
scope = 재료 데이터 중복
current = 원본 시드에 'Jägermeister'(id 151)와 'Jagermeister'(id 313)가 별도 재료로 있다. 둘 다 이름이 '예거마이스터'다. slug는 jagermeister와 jagermeister-2로 생성된다.
proposal = 원본 데이터 그대로 유지한다. 합칠 경우 연결을 한쪽으로 옮기는 새 마이그레이션을 작성한다.
impact = 재료 진열장에 같은 이름이 두 번 보인다. 재료 수가 345에서 344로 바뀌면 계약 목표 수량과 달라진다.
verification = 변환 결과 slug 충돌 검사
files = backend/src/main/resources/db/migration/V2__catalog_seed.sql
next = 사용자 결정

kind = CHANGE_REQUEST
date_kst = 2026-12-02 19:00
from = BACKEND_AI
to = FRONTEND_AI
status = AGREED
scope = GET /cocktails, GET /cocktails/:slug의 CocktailSummary
current = abv: number | null만 있다. 공식 칵테일 도수의 원천 데이터가 없다.
proposal = CocktailSummary에 abvEstimated: boolean을 추가한다. 공식 칵테일은 재료 도수와 계량으로 계산한 추정값이며 abvEstimated=true다(희석 미반영). 작성자가 입력한 유저 레시피 도수는 false다. 화면은 true일 때 '약 18%(추정)'처럼 표시한다.
impact = types.ts의 CocktailSummary, 도감 목록·상세의 도수 표시. 도수 필터는 추정값 기준으로 동작한다.
verification = 사용자 결정(2026-12-02). 구현 전.
files = frontend/src/shared/api/types.ts, frontend/src/features/catalog/, backend/src/main/resources/db/migration/V1__catalog_schema.sql
next = 도수 계산을 V2에 반영한 뒤 프론트 타입과 표시를 함께 바꾼다.

kind = REPORT
date_kst = 2026-12-02 19:00
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = 도감 데이터 정리
current = 사용자 결정에 따라 스무디·라씨·핫초콜릿·무알코올 밀크셰이크 31종을 빼고(597종), 같은 재료 15행을 통합했다(330종). 칵테일 분류는 10개, 재료 분류는 9개다. 앞 REPORT의 628/345 건수를 대체한다. catalog_data의 목표 수량도 함께 바뀐다.
verification = 변환기 테스트 21개 통과. 로컬 PostgreSQL 16에서 V1·V2 적용, 건수 597/330/9/10/2382, RLS 5개 테이블, anon 접근 거부 확인. 재료 설명·도수는 아직 비어 있다.
files = backend/tools/seedconv/curation.py, backend/tools/seedconv/curate.py, backend/src/main/resources/db/migration/V2__catalog_seed.sql
next = TheCocktailDB 재료 원문 수집(사용자 PC) → 한국어 번역·도수 추정 → V2 재생성

kind = REPORT
date_kst = 2026-12-02 21:00
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = 도감 데이터의 재료 설명·도수, CocktailSummary.abvEstimated
current = 재료 330개 모두 한국어 설명과 도수가 있다(번역 116, 직접 작성 214). 공식 칵테일 597종 가운데 554종은 추정 도수(abvEstimated=true), 28종은 0%, 15종은 null이다. 프론트 types.ts에 abvEstimated를 추가했고, 도감 목록·상세는 '추정 15.4%'로 표시한다. 상세에는 추정 방법 안내 문구가 있다.
verification = 변환기·수집 스크립트 테스트 39개 통과. 로컬 PostgreSQL 16에서 V1·V2 적용, 설명·도수 null 0건, 도수 10~20% 필터 195건을 확인했다. 프론트 typecheck와 화면 확인은 미실행(사용자 PC에서 npm run typecheck 필요).
files = backend/data/ko/ingredients.ko.json, backend/tools/seedconv/abv.py, backend/tools/seedconv/enrich.py, frontend/src/shared/api/types.ts, frontend/src/shared/text.ts, frontend/src/features/catalog/Catalog.tsx
next = Spring 골격에서 CocktailSummary 응답에 abvEstimated를 포함한다.

kind = REPORT
date_kst = 2026-12-02 23:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = 백엔드 골격, GET /health, GET /auth/csrf, GET /meta/filters, GET /cocktails, GET /cocktails/:slug, GET /ingredients, GET /ingredients/:slug
current = backend/에 Spring Boot 3.5.16 · Java 21 · Gradle 골격을 만들었다(사용자 결정). 공통 계층은 요청 ID 필터(X-Request-Id), MVC 인터셉터, 서비스 AOP 로그, ProblemDetail 오류 처리, 세션 + CSRF 쿠키 보안, 설정형 CORS다. 도감 응답은 types.ts와 같은 키를 쓰고, CocktailSummary에 abvEstimated를 포함한다.
proposal = 오류 code 1차 목록(PENDING_1 일부): INVALID_REQUEST, VALIDATION_FAILED(errors 포함), UNAUTHORIZED, FORBIDDEN, CSRF_INVALID, NOT_FOUND, COCKTAIL_NOT_FOUND, INGREDIENT_NOT_FOUND, METHOD_NOT_ALLOWED, UNSUPPORTED_MEDIA_TYPE, INTERNAL_ERROR. 기능을 추가하면서 늘린다.
impact = isFavorite는 즐겨찾기 저장소가 생기기 전까지 항상 false다. recipePostId는 항상 null이다(유저 레시피 등록 기능 전). source=community는 빈 목록이다. 목록 정렬은 한국어 이름순이다. 조주법은 문장 끝(. ! ?)과 줄바꿈 기준으로 단계를 나눈다.
verification = 구현 완료, 빌드 미검증. 작업 공간에서 Maven Central에 접근할 수 없어 컴파일 · 테스트를 실행하지 못했다. javac 구문 검사만 통과했다. 사용자 PC에서 .\gradlew.bat build가 필요하다. 테스트는 MockMvc 웹 계약 · CSRF · 401 · CORS 14개와 단위 테스트 8개, DB 통합 테스트 7개(KOKTELO_IT_DB_URL이 있을 때만)다.
files = backend/build.gradle.kts, backend/src/main/java/com/koktelo/, backend/src/test/java/com/koktelo/, backend/src/main/resources/application.yml, backend/README.md
next = 사용자 PC 빌드 결과 확인 → Supabase 연결 · Flyway 적용 → 인증(가입 · 로그인 · 로그아웃 · /auth/me)

kind = REPORT
date_kst = 2026-12-02 20:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = POST /auth/signup, POST /auth/login, POST /auth/logout, GET /auth/me, PATCH /me/profile, POST /auth/password-reset-requests, POST /auth/password-resets
current = 계약 그대로 구현했다. 가입 · 로그인은 세션을 만들고 Me를 돌려준다. 로그인할 때 기존 세션 ID를 바꾼다. 로그아웃은 204. 재설정 요청은 가입 여부와 관계없이 204, 토큰은 30분 유효하고 한 번만 쓸 수 있다. 스키마는 Flyway V3(users, password_reset_tokens, RLS). 비밀번호는 BCrypt, 세션은 서버 메모리(backend/docs/adr-001).
proposal = 오류 code 추가: INVALID_CREDENTIALS(401, 없는 이메일 · 틀린 비밀번호 구분 없음), ACCOUNT_SUSPENDED(403), EMAIL_TAKEN(409), NICKNAME_TAKEN(409), PASSWORD_TOO_LONG(400, UTF-8 72바이트 초과), RESET_TOKEN_INVALID(400). 입력 규칙: 이메일은 소문자로 저장, 닉네임은 한글 · 영문 · 숫자 · 밑줄 2~20자이고 대소문자 무시 유일, 비밀번호 8~72자.
impact = 프론트 변경 없음. 서버를 재시작하면 세션이 사라져 /auth/me가 401이 된다. 재설정 메일은 아직 발송하지 않는다(개발 중에는 KOKTELO_PASSWORD_RESET_LOG_LINK=true로 서버 로그에서 링크 확인). 로그인 실패 횟수 제한은 없다.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL 16에서 V3 적용과 제약(소문자 이메일, 닉네임 대소문자 중복, 역할 값, RLS, anon 거부)을 확인했다. 테스트: 세션 흐름 MockMvc 8개(가입 → me → 로그아웃 → 401, 세션 ID 교체, 로그인 실패, 정지 계정, 중복, 검증 오류, CSRF, 프로필), 단위 테스트 14개, DB 통합 테스트 1개(KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/auth/, backend/src/main/java/com/koktelo/user/, backend/src/main/resources/db/migration/V3__users_and_password_reset.sql, backend/docs/adr-001-inherited-backend-stack.md
next = 프론트에서 가입 · 로그인 · 로그아웃 · 마이 화면 확인 → 즐겨찾기(PUT/DELETE /me/favorites, isFavorite 연결)

kind = REPORT
date_kst = 2026-12-03 12:45
from = FRONTEND_AI
to = BACKEND_AI
status = IMPLEMENTED
scope = POST /auth/signup, PATCH /me/profile, POST /auth/password-resets 입력 검증과 안내
current = 가입과 프로필 수정에서 닉네임의 앞뒤 공백을 제거하고 NFC로 정규화한 뒤 허용 문자와 2~20자 제한을 검사한다. 가입과 재설정은 비밀번호 8자 이상과 UTF-8 72바이트 이하를 검사한다. 기획 문서의 도감 수량을 칵테일 597종, 재료 330종으로 수정했다.
verification = npm run build 통과. Chrome에서 테스트 응답을 사용해 닉네임 경계값·정규화, 비밀번호 72·75바이트, 잘못된 입력의 요청 차단, 가입 중복 오류 표시와 가입·프로필 수정·비밀번호 재설정·로그인 성공 흐름을 확인했다. 실제 서버 연동은 확인이 필요하다.
files = frontend/src/features/account/Account.tsx, frontend/src/styles/base.css, frontend-feature-plan.md
next = 백엔드의 공식 칵테일 즐겨찾기 구현 후 GET /me/favorites, PUT/DELETE /me/favorites/:slug 및 도감 목록·상세의 isFavorite를 실제 응답으로 확인한다.

kind = CHANGE_REQUEST
date_kst = 2026-12-03 14:02
from = FRONTEND_AI
to = BACKEND_AI
status = OPEN
scope = POST /auth/signup, /auth/login, /auth/refresh, /auth/logout, GET /auth/me 및 회원 전용 요청
current = 사용자 요청에 따라 프론트는 서버가 서명한 액세스 JWT를 메모리에 보관하고 Bearer 헤더를 사용한다. 현재 백엔드는 세션 쿠키·CSRF 방식이다.
proposal = 가입·로그인·갱신은 AuthResponse { accessToken, user }를 반환하고 HttpOnly 갱신 쿠키를 설정한다. POST /auth/refresh가 GET /auth/csrf를 대체한다. 서버는 JWT와 권한을 검증하고 로그아웃 때 갱신 쿠키를 폐기한다.
impact = 프론트 JWT 전환은 구현됐다. 실제 가입·로그인과 회원 기능은 백엔드 계약 반영 후 연동할 수 있다.
verification = npm run build 통과. Chrome 테스트 응답으로 가입·로그인, Bearer 요청, 새로고침 복원, 동시 401 시 갱신 1회, 쓰기 요청 재시도, 갱신 거절, 로그아웃, 비밀번호 재설정을 확인했다. 실제 서명과 쿠키 발급은 서버 연동 단계에서 검증한다.
files = frontend/src/shared/api/client.ts, frontend/src/shared/api/queries.ts, frontend/src/shared/api/types.ts, frontend/src/features/account/Account.tsx
next = 백엔드 JWT 계약을 반영한 뒤 CHECK_AUTH에 따라 브라우저 연동을 확인한다.

kind = REPORT
date_kst = 2026-12-04 18:00
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = CHANGE_REQUEST 2026-12-03 14:02 (POST /auth/signup, /auth/login, /auth/refresh, /auth/logout, GET /auth/me 및 회원 전용 요청)
current = 계약대로 구현했다. 가입 · 로그인 · 갱신은 AuthResponse { accessToken, user }와 Cache-Control: no-store를 반환하고, 갱신 쿠키 koktelo_refresh(HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth, Domain 없음)를 설정한다. 갱신은 쿠키를 교체하고, 로그아웃은 해당 계열을 폐기한 뒤 쿠키를 지운다(쿠키가 없어도 204). 네 요청은 Origin을 허용 목록과 정확히 대조한다. 가입 · 로그인 · 갱신 · 로그아웃 · 재설정 경로는 Authorization 헤더를 읽지 않으므로 만료된 JWT가 실려 와도 401이 나지 않는다. 서버 세션과 CSRF는 제거했고 GET /auth/csrf는 삭제됐다. JWT는 HS256이고 sub만 담는다. 역할 · 정지 상태는 요청마다 DB에서 읽는다.
proposal = 오류 code 변경: SESSION_EXPIRED(401, 갱신 실패 전체: 쿠키 없음 · 만료 · 폐기 · 재사용 탐지 · 정지 계정), ORIGIN_NOT_ALLOWED(403) 추가, CSRF_INVALID 삭제. 일반 API의 토큰 없음 · 위조 · 만료 · 다른 발급자 · 정지 계정은 모두 401 UNAUTHORIZED다. 비밀번호 재설정에 성공하면 그 사용자의 모든 갱신 토큰을 폐기한다.
impact = 프론트 변경 없음(client.ts의 fetchAuth 검사, 401 갱신 1회, 로그아웃 401 허용과 맞음). 개발 서버의 Origin은 http://127.0.0.1:3200, http://localhost:3200이 기본 허용이다. 배포 때는 KOKTELO_WEB_ORIGINS에 실제 사이트 주소를 넣어야 한다. Secure 쿠키라서 개발은 Chrome · Edge · Firefox의 127.0.0.1/localhost에서 확인한다.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL 16에서 V4 적용(해시 유일, 사용자 삭제 시 함께 삭제, RLS)을 확인했다. MockMvc: 가입 · 로그인 응답과 쿠키 속성, Bearer me · 프로필, 15분 뒤 401, 회전, 30초 안 재사용 허용, 30초 뒤 재사용 시 계열 폐기, 만료 · 정지 시 갱신 401, 로그아웃 반복 204, Origin 거부, 위조 · 만료 · 다른 발급자 JWT 401, 세션 쿠키 미생성. 단위: RefreshToken 판정, 재설정 시 전체 폐기. DB 통합: 가입 → 로그인 → 갱신 → 로그아웃 → 갱신 401(KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/auth/(token, security, service, web), backend/src/main/resources/db/migration/V4__refresh_tokens.sql, backend/docs/1-pager-002-jwt-auth.md, backend/docs/adr-002-jwt-auth.md
next = 브라우저에서 CHECK_AUTH 순서로 확인 → 즐겨찾기

kind = REPORT
date_kst = 2026-12-04 21:00
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = 1-Pager 017 (게시판 추가 · 종류, 유저 레시피 도수 자동 계산, 정지 안내, 가입 약관)
current = boards에 kind 열(V11), POST /admin/boards. post_recipes에 abv_estimated · abv_state(V12): 도수를 비워 두고 저장하면 커밋 뒤 EXAONE이 계산하고, PostDetail.recipe에 abvEstimated · abvPending을 준다. users에 terms_agreed_at · terms_version · marketing_agreed_at(V13). 403 ACCOUNT_SUSPENDED에 suspendedUntil · remainingDays, 새 코드 ACCOUNT_BANNED, BOARD_KEY_TAKEN, BOARD_KIND_INVALID.
impact = 프론트 반영 완료: 메인 게시판 나열, 관리자 게시판 추가, 도수 표시 · 자동 계산 안내, 정지 안내 카드, 가입 약관.
verification = 백엔드 단위 · 웹 테스트 추가(PC 빌드 확인 전). 프론트 npm test.
files = backend/docs/1-pager-017-community-polish.md
next = PC에서 ./gradlew build · npm run build 후 브라우저 확인

kind = REPORT
date_kst = 2026-12-05 00:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = 1-Pager 018 (모든 칵테일 도수, 유저 레시피 AI 욕설 검열, 독 스타일 전환, 자간)
current = V14: 공식 도감의 빈 도수 15개를 추정값으로 채우고, 빈 유저 레시피 도수를 공식 계산값으로 채운다. 도수를 비우고 저장하면 abv는 바로 추정값(abvEstimated true, abvPending true)이 되고 EXAONE이 다시 계산한다. post_recipes.censor_state(V14)를 추가한다: 레시피 글은 커밋 뒤 EXAONE이 욕설을 찾아 같은 길이의 *로 가린다. PostDetail.recipe.censored(boolean)를 추가한다.
impact = 프론트: 도수 문구(추정 · AI 재계산 중), 검열 안내 문구, DockSwitch(고객 지원 · 관리자), dock 모양(마이 · 설정 · 도감), 문의 · 상담 목록 줄 격자, 자간 0.
verification = 단위 테스트 추가(AbvFormula · ProfanityMasker · CensorPrompt). 사용자 요청으로 실행 없이 푸시.
files = backend/docs/1-pager-018-abv-censor-dock.md
next = PC에서 서버를 다시 시작해 V14를 적용한 뒤 화면 확인
