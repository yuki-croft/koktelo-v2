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
refresh_cookie = 가입·로그인·갱신·로그아웃만 같은 출처의 쿠키를 허용한다. 갱신 토큰은 서버가 Secure; HttpOnly; SameSite=Strict; Path=/api/v1/auth인 호스트 전용 쿠키로 설정한다. JSON에는 액세스 JWT와 사용자 정보만 포함한다.
auth_origin = 쿠키를 사용하는 네 POST 요청의 Origin을 서버에서 허용된 웹 출처와 대조한다. 실제 배포는 HTTPS를 사용하고 /api를 같은 출처로 제공한다.
auth_cache = 가입·로그인·갱신 응답은 Cache-Control: no-store를 반환한다. 프론트는 JWT의 클레임을 권한 판정에 사용하지 않는다. 사용자 화면에 사용하는 역할은 서버가 반환한 user.role 또는 GET /auth/me의 role이다.
auth_retry = 새로고침하면 POST /auth/refresh로 인증을 복원한다. Bearer 요청이 401을 받으면 동시에 발생한 갱신 요청을 하나로 합치고, 갱신된 JWT로 해당 요청을 한 번 재시도한다. 401은 업무 처리 전에 반환해야 하며 권한 부족에는 403을 사용한다. 갱신이 401이거나 재시도도 401이면 프론트 인증 상태와 사용자별 조회 데이터를 정리한다.
media = 본문·댓글·조주법은 평문이다. 이미지는 승인된 HTTP(S) 미디어 주소나 같은 출처의 경로를 받는다. 이미지가 비어 있으면 imageUrl: null을 반환한다.
access = PUBLIC은 비회원 허용, JWT는 유효한 액세스 JWT 필요, REFRESH_COOKIE는 갱신 쿠키 사용, OWNER는 본인만, ADMIN은 admin 또는 master, MASTER는 master만이다. JWT 서명·만료, 자원 소유권과 운영 권한은 서버에서 검증한다.

SECTION AUTH_ACCOUNT_NOTIFICATIONS

ROUTE GET /auth/me
access = JWT
response = Me { id, nickname, email, role, joinedAt }. 토큰이 없거나 유효하지 않으면 401.

ROUTE POST /auth/refresh
access = REFRESH_COOKIE
response = AuthResponse { accessToken, user: Me }. 유효한 갱신 쿠키가 필요하며, 쿠키가 없거나 만료·폐기된 경우 401.
effect = 새 액세스 JWT를 발급하고 갱신 쿠키를 교체한다.

ROUTE POST /auth/signup
access = PUBLIC
body = { email, nickname, password }
response = AuthResponse { accessToken, user: Me } + 갱신 쿠키 설정.

ROUTE POST /auth/login
access = PUBLIC
body = { email, password }
response = AuthResponse { accessToken, user: Me } + 갱신 쿠키 설정. 실패 시 ProblemDetail.

ROUTE POST /auth/logout
access = REFRESH_COOKIE
effect = 갱신 토큰을 폐기하고 쿠키를 만료시킨다. 액세스 JWT가 만료됐거나 쿠키가 이미 없을 때도 반복 요청은 204를 반환한다. 프론트는 성공 또는 401을 받으면 메모리의 JWT와 로그인 상태를 지운다.

ROUTE POST /auth/password-reset-requests
access = PUBLIC
body = { email }
effect = 재설정 접수. 가입 여부와 관계없이 동일 응답 형식. 이메일 링크 경로는 /password/reset?token=...

ROUTE POST /auth/password-resets
access = PUBLIC
body = { token, password }
effect = 비밀번호 변경. 만료되거나 사용된 토큰은 거부.

ROUTE PATCH /me/profile
access = JWT
body = { nickname }
response = 갱신된 Me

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
response = ManagedBoard[]에 key, name, description, enabled 포함.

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

ROUTE PATCH /posts/:id
access = OWNER
body = PostInput
response = { id }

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
effect = 신고 접수.

ROUTE POST /uploads
access = JWT
body = multipart/form-data, image 필드 1장. JPEG·PNG·WebP, 최대 5MB.
response = { mediaId }
effect = 썸네일·원본 제공 시 연결된 게시글의 접근 범위를 적용한다.

post_model = PostInput = { board, title, body, imageMediaId, recipe }. 질문 글의 recipe는 null, 레시피 글의 recipe는 RecipeInput이다.
recipe_example = {"name":"유자 진 피즈","categorySlug":"fizz","abv":12,"ingredients":[{"ingredientSlug":"gin","amount":45,"unit":"ml"}],"instructions":["잔에 얼음을 채웁니다.","재료를 섞고 탄산수를 붓습니다."]}
recipe_rules = 읽기 응답 재료 행의 ingredientName은 선택 사항이다. 식별자는 ingredientSlug다. 글 저장 자체로 도감 등록을 실행하지 않는다.
visibility_rules = 글의 수정·삭제·숨김·복원에 맞춰 연결 레시피 공개 상태를 동기화한다.
upload_followup = 이미지 업로드 후 글 저장이 실패할 수 있다. 미연결 업로드의 만료·정리 기준을 정한다.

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
response = Page<Ingredient>. 진열장과 레시피 편집 재료 검색에서 공용.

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
response = 문의를 저장한 뒤 { id }
effect = EXAONE 자동 답변 작업 시작.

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
body = { content }(앞뒤 공백 제거 1~2000자)
response = text/event-stream. event thinking {} → delta { text }(여러 번) → done { userMessageId, messageId, title } 또는 error { code, detail }. 스트림을 열기 전 오류(400 · 404 · 409 CHAT_BUSY · CHAT_ESCALATED · CHAT_LIMIT, 503 CHAT_SERVER_BUSY)는 일반 problem+json이다. 질문과 답은 답이 끝난 뒤 함께 저장되고, 실패하면 둘 다 저장되지 않는다.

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
query = state, page, size
response = Page<Report>

ROUTE PATCH /admin/reports/:id
access = ADMIN
body = { state }
effect = 신고 상태 변경. 값은 open, dismissed, actioned.

ROUTE GET /admin/boards
access = ADMIN
response = ManagedBoard[]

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
current_admin_scope = 기존 게시판 설정 변경, 글 숨김·복원, 신고 처리, 유저 상태 변경, 일반 관리자 부여·회수. 관리자용 숨김 글 본문 상세와 게시판 신설·삭제는 현재 프론트 호출에 없다.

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
date_kst = 2026-12-04 20:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = DB 스키마(Flyway V5~V8): 커뮤니티 · 유저 레시피, 즐겨찾기, 고객 지원 · 알림, 관리자 조치 내역
current = 계약의 나머지 자원에 필요한 테이블을 만들었다. API는 아직 없고 기능별로 구현한다. 유저 레시피는 post_recipes 한 곳에 저장하고, 도감 등록 시 cocktails 행(source=community, recipe_post_id)이 요약만 갖는다. 공개 여부는 연결 글의 hidden · deleted_at을 따른다. 게시판은 recipes · questions 2개를 시드했다.
proposal = 서버 제약은 프론트 입력 제한과 같다: 제목 120, 본문 8000, 레시피 이름 80, 단위 12, 분량 > 0, 조주법 4000(줄 = 단계), 댓글 1000, 신고 사유 500, 문의 제목 120 · 본문 5000, 게시판 이름 40 · 설명 160, 조치 사유 240, 업로드 JPEG · PNG · WebP ≤ 5MB. 같은 사용자의 같은 글 중복 신고는 거부한다(API에서 409 예정). 문의당 AI 댓글은 DB에서 1건으로 제한한다.
impact = 프론트 변경 없음.
verification = 로컬 PostgreSQL 16에 V1~V8(V2 실데이터 포함) 적용, 24개 테이블 RLS 활성, anon · authenticated 권한 0건, 제약 위반 33개 시나리오가 의도대로 허용 · 거부됨. Supabase 적용 전.
files = backend/src/main/resources/db/migration/V5__community.sql ~ V8__moderation_actions.sql, backend/docs/1-pager-003-remaining-schema.md, backend/docs/erd/
next = 즐겨찾기 API(GET /me/favorites, PUT/DELETE /me/favorites/:slug, isFavorite) → 커뮤니티

kind = REPORT
date_kst = 2026-12-04 21:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /me/favorites, PUT /me/favorites/:slug, DELETE /me/favorites/:slug, GET /cocktails · /cocktails/:slug의 isFavorite
current = 계약대로 구현했다. PUT · DELETE는 멱등이고 204를 반환한다(이미 설정 · 해제된 상태여도 204). 대상은 공식 칵테일이며, 없는 slug나 유저 레시피 slug는 404 COCKTAIL_NOT_FOUND다. 목록은 공식 칵테일과 유저 레시피를 즐겨찾기한 시각의 최신순으로 섞어 Page<FavoriteSummary>로 돌려준다. kind=cocktail은 slug, kind=recipe는 postId · catalogSlug(도감 미등록이면 null)만 포함한다. 삭제 · 숨김 글의 레시피 즐겨찾기는 목록에서 뺀다. 도감 목록 · 상세는 Bearer가 있으면 isFavorite를 계산한다(비로그인은 false). 모든 API 응답은 Spring Security 기본 Cache-Control(no-cache, no-store, max-age=0, must-revalidate)을 가진다.
proposal = PUT · DELETE /me/favorites/recipes/:id는 커뮤니티(글) 기능과 함께 구현한다. 유저 레시피 imageUrl은 미디어 저장소 결정 전까지 null이다.
impact = 프론트 변경 없음. 즐겨찾기 토글 후 invalidate('/cocktails', '/posts', '/me/favorites') 흐름과 맞는다.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL에서 목록 UNION(숨김 글 제외 · 최신순 · 도감 slug 연결) · 개수 · 멱등 추가 SQL을 확인했다. MockMvc: 401, 204, 404, 유니언 모양, size 검증, 도감 isFavorite(로그인 · 비로그인)와 no-store 유지. 단위: 공식 칵테일만 허용, 페이지 계산. DB 통합: 추가 2회 → 목록 → 해제 2회(KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/favorite/, backend/src/main/java/com/koktelo/catalog/web/CatalogController.java, backend/docs/1-pager-004-favorites.md
next = 브라우저에서 도감 즐겨찾기 토글 · 마이 즐겨찾기 목록 확인 → 커뮤니티(게시판 · 글 · 댓글 · 좋아요 · 레시피 즐겨찾기)

kind = REPORT
date_kst = 2026-12-04 23:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /boards, GET /posts, GET /posts/:id, POST /posts, PATCH /posts/:id, DELETE /posts/:id, PUT /posts/:id/catalog, GET /me/posts
current = 계약대로 구현했다. POST는 201 + { id }, PATCH는 200 + { id }, DELETE와 도감 등록은 204다. 레시피 게시판 글은 recipe가 필수이고 질문 게시판 글은 recipe가 null이어야 한다. 수정할 때 게시판은 바꿀 수 없다. 삭제는 소프트 삭제이고, 숨김 · 삭제 글은 모든 경로에서 404 POST_NOT_FOUND다. 도감 등록은 cocktails에 slug=recipe-<글ID>(source=community) 행을 만들고, 레시피를 수정하면 요약(이름 · 분류 · 도수)을 맞춘다. 원본 글이 숨김 · 삭제되면 도감 목록 · 상세에서도 사라진다. 유저 레시피 도감 상세는 재료 계량을 "45 ml"처럼 분량 + 단위로, 조주법은 작성자가 입력한 단계 그대로 돌려주고 recipePostId를 채운다. canRegister는 작성자이고 레시피가 있고 미등록일 때만 true다. excerpt는 본문 공백을 합친 앞 140자다.
proposal = 오류 code 추가: POST_NOT_FOUND(404), BOARD_CLOSED(403), BOARD_IMMUTABLE(400), RECIPE_REQUIRED · RECIPE_NOT_ALLOWED · RECIPE_TOO_LONG(400, 조주법 합친 길이 > 4000), UNKNOWN_CATEGORY · UNKNOWN_INGREDIENT(400), MEDIA_INVALID(400), CATALOG_NOT_ELIGIBLE(400), CATALOG_ALREADY_REGISTERED(409). 재료는 최대 30개, 조주법은 최대 30단계(단계당 500자)다.
impact = 프론트 변경 없음. 단, 이미지 업로드(POST /uploads)는 3단계라서 지금은 사진을 붙여 저장하면 업로드 요청이 실패한다. imageUrl은 미디어 저장소 결정 전까지 null이다. 좋아요 · 댓글 · 레시피 즐겨찾기 경로는 2단계다(상세의 likedByMe · isRecipeFavorite는 이미 실제 값을 계산).
verification = 구현 완료, PC 빌드 확인 전. MockMvc 7개(권한, 필드 오류, 201 · 204 · 403 · 404 · 400, PostDetail 모양, 정렬 검증), 단위(레시피 규칙 · slug 해석 · 조주법 정리와 길이, 요약문), DB 통합 1개(작성 → 수정 → 등록 → 도감 → 삭제, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/community/, backend/src/main/java/com/koktelo/catalog/(Cocktail, CocktailQueryService, CocktailSpecifications, CatalogMapper), backend/docs/1-pager-005-community-posts.md
next = 브라우저에서 글 작성 · 수정 · 삭제 · 도감 등록 확인 → 2단계(댓글 · 좋아요 · 레시피 즐겨찾기)

kind = REPORT
date_kst = 2026-12-04 09:40
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /posts/:id/comments, POST /posts/:id/comments, PUT · DELETE /posts/:id/like, PUT · DELETE /me/favorites/recipes/:id
current = 계약대로 구현했다. 댓글 목록은 공개이고 최신순이며, 로그인 사용자가 쓴 댓글은 canEdit=true다. 댓글 작성은 201 + { id }이고 본문은 앞뒤 공백을 지운 1~1000자다. 다른 사람의 글에 댓글을 달면 글쓴이에게 알림(type=comment, title "새 댓글", description "<닉네임>님: <앞 60자>", targetPath /community/posts/<id>)이 저장된다. 좋아요와 레시피 즐겨찾기는 멱등 204다. 숨김 · 삭제 글에는 댓글 · 좋아요 · 레시피 즐겨찾기를 할 수 없고(404), 레시피 즐겨찾기 해제는 글 상태와 관계없이 된다. 레시피가 없는 글은 즐겨찾기 400 NOT_RECIPE_POST다. 좋아요 · 댓글 개수는 SQL로 원자적으로 증감하므로 동시 요청이나 글 수정으로 개수가 틀어지지 않는다.
proposal = 댓글 수정 · 삭제는 계약과 화면에 없어 만들지 않았다. 알림 조회(GET /me/notifications, PUT /me/notifications/:id/read)는 다음 단계에서 구현한다.
impact = 프론트 변경 없음.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL에서 좋아요 2회 → 개수 1, 해제 2회 → 0, 댓글 수 증가, 알림 행 생성 SQL을 확인했다. MockMvc(댓글 공개 · 쓰기 401 · 201 · 필드 오류 · 204 · 404, 레시피 즐겨찾기 204), 단위(알림 대상 · 문구, 레시피 즐겨찾기 규칙), DB 통합(상세 likedByMe · isRecipeFavorite · 개수, 글 수정 후 개수 유지, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/community/(domain/Comment, service/CommentService · LikeService, web/ReactionController, repository/ReactionStore), backend/src/main/java/com/koktelo/favorite/, backend/src/main/java/com/koktelo/notification/repository/NotificationStore.java, backend/docs/1-pager-006-comments-likes.md
next = 브라우저에서 좋아요 · 댓글 · 레시피 즐겨찾기 확인 → 알림 조회 → 3단계(신고 · 업로드)

kind = REPORT
date_kst = 2026-12-04 13:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /me/notifications, PUT /me/notifications/:id/read
current = 계약대로 구현했다. 목록은 본인 알림만 최신순(created_at, id 내림차순) Page<Notification>이고 page · size 규칙은 다른 목록과 같다(size 1~100, 기본 20). Notification은 { id(문자열), title, description, targetPath(null 가능), createdAt(ISO-8601 UTC), read }다. 읽음 처리는 204이고 여러 번 보내도 처음 읽은 시각을 유지한다. 남의 알림이나 없는 알림은 구분하지 않고 404 NOTIFICATION_NOT_FOUND다.
proposal = 안 읽은 개수, 모두 읽음, 알림 삭제는 계약과 화면에 없어 만들지 않았다. 종 아이콘에 안 읽은 표시가 필요하면 GET /me/notifications/unread-count 같은 경로를 계약에 먼저 추가하자.
impact = 프론트 변경 없음.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL에서 최신순 정렬, 남의 알림 갱신 0건, 두 번 읽어도 read_at 유지를 확인했다. MockMvc(401, 응답 모양 · targetPath null, size 101 → 400, 읽음 204 · 404), 단위(404 변환, 페이지 계산), DB 통합(댓글 → 글쓴이 알림 → 다른 사용자 읽음 404 → 본인 읽음 → read=true, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/notification/, backend/src/main/java/com/koktelo/common/web/PageQuery.java, backend/docs/1-pager-007-notifications.md
next = 브라우저에서 알림 목록 · 읽음 확인 → 커뮤니티 3단계(신고 · 업로드)

kind = REPORT
date_kst = 2026-12-04 14:10
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = POST /reports
current = 계약대로 구현했다. 201 + { id }이고 새 신고 상태는 open이다. postId는 숫자 문자열, reason은 앞뒤 공백을 지운 1~500자다. 같은 사용자가 같은 글을 다시 신고하면 409 REPORT_DUPLICATE("이미 신고한 글이에요."), 자기 글은 400 REPORT_OWN_POST("내 글은 신고할 수 없어요."), 숨김 · 삭제 글은 404 POST_NOT_FOUND다. 신고만으로 글을 자동 숨김하지 않는다.
proposal = 신고 버튼이 작성자에게도 보인다. canEdit=true인 글에서는 버튼을 숨기면 400 안내를 볼 일이 없다(선택 사항, 서버는 지금처럼 막는다).
impact = 프론트 변경 없음(위 제안은 선택).
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL에서 같은 글 두 번째 신고는 반환 행 없음(한 건만 저장)을 확인했다. MockMvc(401, 201 · 사유 공백 제거, 사유 빈 값 · 501자 · postId 형식 400, 409 · 404 · 400 전달), 단위(숨김 404, 자기 글 400, 중복 409, 접수), DB 통합(신고 → open 1건 → 재신고 409, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/community/(dto/ReportInput, repository/ReportStore, service/ReportService, web/ReportController), backend/docs/1-pager-008-reports.md
next = 업로드(POST /uploads, 저장소 결정 후) → 고객 지원 · AI → 관리자(신고 목록 · 상태 변경 포함)

kind = REPORT
date_kst = 2026-12-04 15:20
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /support/tickets, POST /support/tickets, GET /support/tickets/:id, EXAONE 자동 답변
current = 계약대로 구현했다. 접수는 201 + { id }이고 제목 1~120자 · 본문 1~5000자(앞뒤 공백 제거)다. 목록은 본인 문의만 최신순, 상세는 작성자만 볼 수 있고 남의 문의 · 없는 문의는 404 TICKET_NOT_FOUND다. 상세 comments는 오래된 순이고 source는 ai 또는 staff다. 자동 답변은 접수 커밋 뒤 서버에서 따로 만든다(EXAONE K-EXAONE 2.5). 성공하면 ai 댓글 1건 저장 · aiReplyState=complete · 작성자 알림(type=ticket_reply, title "문의 답변", targetPath /support/<id>)을 한 트랜잭션으로 처리한다. 실패하면 최대 3회까지 다시 시도하고(1분 주기 점검), 모두 실패하거나 키가 없으면 aiReplyState=failed다. 프론트의 5초 폴링은 pending일 때만 돌므로 failed · complete에서 멈춘다.
proposal = 관리자 문의 목록 · 상세 · 운영팀 답변 · 상태 변경과 운영팀 답변 알림은 관리자 단계에서 구현한다.
impact = 프론트 변경 없음.
verification = 구현 완료, PC 빌드 · 실제 EXAONE 호출 확인 전. 로컬 PostgreSQL에서 임대 중 재선점 0건, 임대 만료 후 재시도 대상, AI 댓글 두 번 → 1건, 시도 소진 정리를 확인했다. MockMvc(401, 201 + Location, 제목 · 본문 검증, 목록 · 상세 모양, 404), 단위(접수 이벤트, 남의 문의 404, 작업자 선점 · 성공 · 재시도 · 마지막 실패 · 키 없음 · 꺼짐, 저장 · 알림 1회, 로컬 HTTP 서버로 EXAONE 요청 모양 · 503 재시도 · 401 즉시 실패 · 429 재시도 · 빈 답), DB 통합(접수 → 선점 → 저장 → 상세 · 알림, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/helpdesk/, backend/src/main/java/com/koktelo/common/config/AsyncConfig.java, backend/docs/1-pager-009-support-ai.md
next = PC에서 문의 접수 → AI 답변 확인 → 관리자 기능

kind = REPORT
date_kst = 2026-12-04 16:10
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = 관리자 권한 규칙, GET /admin/posts, PATCH /admin/posts/:id, GET /admin/reports, PATCH /admin/reports/:id, GET /admin/boards, PATCH /admin/boards/:key
current = /admin/**는 admin · master만(일반 사용자 403 FORBIDDEN, 비로그인 401), PATCH /admin/users/:id/role은 master만이다. 글 관리 목록은 숨김 글을 포함하고 작성자가 삭제한 글은 제외하며 최신순, q는 제목 부분 일치다. ManagedPost는 PostSummary 필드 + hidden 평면 JSON이다. 숨김 변경은 204이고 연결된 유저 도감도 함께 숨겨지거나 복원된다. 신고 목록은 state(open · dismissed · actioned, 빈 값은 전체)로 거르고 Report { id, postId, postTitle, reason, createdAt, state }를 돌려준다. 신고 상태 변경은 204이고 actioned로 바꾸면 같은 트랜잭션에서 글도 숨긴다(dismissed는 글을 건드리지 않음, 복원은 게시물 탭에서). 게시판은 정렬 순서대로 ManagedBoard[]를 주고, 변경은 이름 1~40자 · 설명 0~160자 · enabled 필수로 204다. 없는 신고 404 REPORT_NOT_FOUND, 삭제된 글 404 POST_NOT_FOUND, 없는 게시판 키 404 NOT_FOUND다.
proposal = 없음.
impact = 프론트 변경 없음.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL에서 신고 목록 상태 필터(null 포함), 상태 변경 · 처리자 비움, 제목 검색의 % 이스케이프를 확인했다. MockMvc(401 · 일반 사용자 403 · admin · master 200, ManagedPost · Report · ManagedBoard 모양, hidden 누락 · 잘못된 state · 게시판 이름 검증, 404 전달), 단위(조치 → 글 숨김, 기각 → 그대로, 없는 신고 · 삭제 글 404, 검색어 패턴, 게시판 키), DB 통합(신고 → 조치 → 공개 상세 · 도감에서 사라짐 → 관리자 목록에는 보임 → 복원, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/admin/web/AdminCommunityController.java, backend/src/main/java/com/koktelo/community/(service/CommunityModerationService · BoardAdminService, dto/ModerationDtos), backend/src/main/java/com/koktelo/common/security/SecurityConfig.java, backend/docs/1-pager-010-admin-community.md
next = 관리자 2단계(사용자 상태 · 권한) → 3단계(관리자 고객 지원) → 4단계(민원 통계)

kind = REPORT
date_kst = 2026-12-04 16:50
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /admin/users, PATCH /admin/users/:id/moderation, GET /admin/users/:id/moderation-history, PATCH /admin/users/:id/role
current = 계약대로 구현했다. 목록은 최근 가입순 Page<ManagedUser>(Me + status, suspendedUntil)이고 q는 닉네임 · 이메일 부분 일치, role=member는 일반, staff는 admin + master, 없으면 전체다. 조치는 204이고 사유 1~240자, suspended는 지금보다 미래인 suspendedUntil이 필요하다(아니면 400 SUSPEND_UNTIL_INVALID). banned · active는 suspendedUntil을 비운다. 위계는 마스터 > 관리자 > 일반이다: 관리자는 일반 사용자만, 마스터는 관리자까지 조치할 수 있고 자기 자신과 마스터 계정은 바꿀 수 없다(403 MODERATION_NOT_ALLOWED). 정지 · 영구 정지하면 대상의 갱신 토큰을 모두 폐기해 바로 로그아웃되고, 남은 액세스 JWT도 다음 요청부터 401이다. 권한 변경은 마스터만(관리자 403) member ↔ admin이고 같은 역할이면 변화 없이 204다. 조치 내역은 최신순 ModerationAction[]이고 action은 화면에 그대로 보이는 한국어 문구다("임시 정지(2026-12-10 18:00 KST까지)", "영구 정지", "정지 해제", "일반 관리자 권한 부여", "관리자 권한 회수"). 없는 사용자는 404 USER_NOT_FOUND다.
proposal = 없음.
impact = 프론트 변경 없음.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL에서 내역 저장 · 최신순 조회, 정지 기한 없는 suspend 거부(CHECK), 역할 필터 검색 SQL을 확인했다. MockMvc(일반 사용자 403, 관리자의 role 변경 403 · 마스터 204, ManagedUser · ModerationAction 모양, status · reason · role 검증), 단위(위계, 정지 기한, 토큰 폐기 여부, 같은 역할 no-op, 문구), DB 통합(권한 부여 → 정지 · 토큰 폐기 · 로그인 차단 → 해제 → 내역, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/admin/web/AdminUserController.java, backend/src/main/java/com/koktelo/user/(service/UserModerationService, repository/ModerationActionStore, dto/AdminUserDtos, domain/User), backend/docs/1-pager-011-admin-users.md
next = 관리자 3단계(관리자 고객 지원) → 4단계(민원 통계)

kind = REPORT
date_kst = 2026-12-04 17:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /admin/support/tickets, GET /admin/support/tickets/:id, POST /admin/support/tickets/:id/comments, PATCH /admin/support/tickets/:id, PENDING_2 · PENDING_3 결정
current = 계약대로 구현했다. 목록은 전체 사용자 문의를 최신순으로 주고 state(빈 값은 전체)와 from · to로 거른다. 상세는 작성자와 관계없이 Ticket을 준다. 운영팀 답변은 201 + { id }이고 본문은 앞뒤 공백을 지운 1~3000자다. 저장과 함께 작성자에게 알림(type=ticket_reply, title "문의 답변", description "운영팀이 '<제목 앞 40자>' 문의에 답변했어요.", targetPath /support/<id>)을 남긴다(관리자 본인 문의면 생략). 상태 변경은 204다. 운영팀 답변 · 상태 변경은 aiReplyState를 바꾸지 않는다. 없는 문의는 404 TICKET_NOT_FOUND다.
proposal = PENDING_2 결정: 처리 상태는 open · in_progress · resolved 사이를 자유롭게 바꿀 수 있다(해결 뒤 재개방 허용). 운영팀 답변이 상태를 자동으로 바꾸지 않는다. PENDING_3 결정: from · to는 YYYY-MM-DD이고 한국 시간(Asia/Seoul) 날짜이며 양 끝 날짜를 포함한다(from 00:00 KST 이상, to 다음 날 00:00 KST 미만). 한쪽만 주면 그쪽만 제한하고, 기본값은 제한 없음이다. 시작일 > 종료일은 400 DATE_RANGE_INVALID. 민원 통계도 같은 기준을 쓴다.
impact = 프론트 변경 없음.
verification = 구현 완료, PC 빌드 확인 전. 로컬 PostgreSQL에서 상태 · 기간 필터(null 조합), 운영팀 댓글 저장과 staff_id 필수 CHECK를 확인했다. MockMvc(일반 사용자 403, KST 날짜 → 구간 전달, 잘못된 state · 날짜 · 역전 기간 400, 상세 모양, 답변 201 · 3001자 400, 상태 204 · 잘못된 값 400 · 404), 단위(답변 알림 · 본인 문의 생략, 404, KST 구간 변환), DB 통합(운영팀 답변 → 작성자 상세 staff 댓글 · 알림 → 해결 → 재개방, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/admin/web/AdminSupportController.java, backend/src/main/java/com/koktelo/helpdesk/(service/AdminSupportService, repository/AdminTicketStore), backend/src/main/java/com/koktelo/common/web/KstDateRange.java, backend/docs/1-pager-012-admin-support.md
next = 관리자 4단계(민원 통계: AI 그룹화)

kind = REPORT
date_kst = 2026-12-04 18:20
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = GET /admin/support/stats, GET /admin/support/stats/groups/:id/tickets, EXAONE 의견 그룹화
current = 계약대로 구현했다. totalTickets는 기간 안 문의 수, unclassifiedCount는 그중 어느 그룹에도 없는 수, groups는 기간 안 문의가 1건 이상인 그룹을 고유 문의 수(ticketCount) 많은 순으로 최대 100개 준다. 같은 (문의, 그룹) 쌍은 한 번만 저장 · 집계되고, 문의는 여러 그룹에 들어갈 수 있다. 근거 목록은 같은 기간 조건으로 그 그룹의 문의를 최신순 Page<TicketSummary>로 준다(없는 그룹 404 OPINION_GROUP_NOT_FOUND). 기간은 문의 관리와 같은 한국 날짜 · 양 끝 포함이고 역전 시 400 DATE_RANGE_INVALID다. 그룹화는 서버가 10분마다 미분류 문의를 최대 20건 묶어 EXAONE에 보내 기존 그룹에 넣거나 새 그룹(제목 · 요약)을 만든다. 실패한 문의는 최대 3번까지 다시 시도하고, 그 뒤에는 분류 대기로 남는다. 키가 없으면 그룹화는 쉰다.
proposal = 새 문의는 다음 그룹화 주기(최대 10분)까지 "분류 대기"에 잡힌다. 화면 안내 문구가 필요하면 stats-note에 "의견 분류는 10분마다 갱신돼요" 같은 설명을 추가해도 좋다(선택).
impact = 프론트 변경 없음. DB 마이그레이션 V9(support_tickets에 classify_attempts · classify_updated_at 추가)가 서버 시작 때 적용된다.
verification = 구현 완료, PC 빌드 · 실제 EXAONE 그룹화 확인 전. 로컬 PostgreSQL에서 V9 적용, 선점(임대 중 재선점 0건), 기간 안 전체 · 미분류 수, 그룹별 고유 문의 수(같은 쌍 중복 무시, 여러 그룹 소속), 기존 그룹 정렬을 확인했다. MockMvc(일반 사용자 403, 통계 모양, 역전 기간 400, 근거 목록 · 404), 단위(응답 해석: 코드블록 · 모르는 ID · 빈 제목 · 긴 제목 · 깨진 JSON, 저장: 같은 제목 새 그룹 1개, 분류기: 꺼짐 · 키 없음 · 0건 · 성공 · 실패, 통계 서비스 · 404), DB 통합(그룹화 결과 저장 → 통계 · 근거 목록 · 미분류 수, KOKTELO_IT_DB_URL이 있을 때만).
files = backend/src/main/java/com/koktelo/admin/web/AdminSupportStatsController.java, backend/src/main/java/com/koktelo/helpdesk/(ai/TicketClassifier · OpinionPrompt · OpinionResult · OpinionWriter, repository/OpinionStore · StatsStore, service/SupportStatsService), backend/src/main/resources/db/migration/V9__ticket_classification.sql, backend/docs/1-pager-013-support-stats.md
next = 전체 기능 브라우저 확인 → 커밋 · 푸시 → 업로드(저장소 결정 후) · 배포

kind = REPORT
date_kst = 2026-12-04 19:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = AI 채팅 상담(GET · POST /support/chats, GET /support/chats/:id, POST /support/chats/:id/messages(SSE), POST /support/chats/:id/escalate), 고객 지원 화면 개편, 기존 자동 답변 응답 한도 수정
current = 사용자 결정(2026-12-04)으로 고객 지원을 AI 채팅 상담 + 운영팀 연결로 바꿨다. 백엔드와 프론트를 함께 수정했다. 답은 EXAONE 스트리밍(reasoning_effort=low)을 SSE로 그대로 넘겨 글자가 생기는 대로 보인다. 상담당 메시지 40개(질문 20번), 한 상담에서 답을 받는 중 새 메시지는 409 CHAT_BUSY다. 운영팀 넘기기는 대화록(최근 대화부터 5000자)을 담은 문의를 만들고 상담을 잠근다. 이후 운영팀 답변 · 알림 · 문의 관리 · 민원 통계는 기존 흐름을 그대로 쓴다. 기존 POST /support/tickets와 자동 답변은 호환용으로 남겼고, 응답 한도를 90초 → 180초, 임대를 2분 → 5분으로 늘렸으며 reasoning_effort=low를 보낸다(90초 초과로 3회 모두 실패한 기록에 따른 수정).
proposal = 프론트 변경 내용: /support는 "AI 상담"(기본) · "운영팀 문의" 탭(SupportHome.tsx), /support/new · /support/chats/:id는 채팅방(Chat.tsx, ChatParts.tsx), 기존 문의 작성 폼(NewTicket)은 없앴다. api.stream(client.ts)은 SSE POST를 읽는다.
impact = 프론트 변경 있음(위). DB 마이그레이션 V10(support_chats · support_chat_messages)이 서버 시작 때 적용된다.
verification = 구현 완료, PC 빌드 · 실제 EXAONE 스트리밍 · 브라우저 확인 전. 로컬에서 스트리밍 클라이언트를 따로 컴파일해 실행했다. 답 조각이 약 100ms 간격으로 바로 전달되고, 멈춘 스트림은 지정 한도(테스트 800ms)에 정확히 끊기는 것을 확인했다. 로컬 PostgreSQL에서 V10 적용, 목록(빈 상담 제외 · 마지막 메시지) · 메시지 순서 · 첫 질문만 제목 · 역할 CHECK를 확인했다. 테스트: MockMvc(401, 생성 · 목록 · 상세 모양, 메시지 검증, 스트림 전 409 problem+json, SSE 이벤트 순서 · 형식, 넘기기 201 · 400), 단위(스트림 줄 해석, 로컬 HTTP 서버로 스트리밍 요청 본문 · 401 · 빈 답 · 시간 한도, 상담 규칙 · 넘기기, 대화록 한도, 스트리밍 서비스 저장 · 실패 · 바쁨 · 풀 가득), DB 통합(상담 → 넘기기 → 문의 · 잠금, KOKTELO_IT_DB_URL이 있을 때만). 프론트 타입 검사는 PC의 npm run build로 한다.
files = backend/src/main/java/com/koktelo/helpdesk/(web/SupportChatController, service/ChatService · ChatStreamService · ChatTranscript, repository/ChatStore, ai/ExaoneStreamClient · StreamChunk · ChatPrompt, dto/ChatDtos), backend/src/main/resources/db/migration/V10__support_chats.sql, backend/docs/1-pager-014-ai-chat.md, frontend/src/features/support/(SupportHome.tsx, Chat.tsx, ChatParts.tsx, Support.tsx), frontend/src/shared/api/(client.ts, types.ts), frontend/src/app/App.tsx, frontend/src/styles/pages.css
next = PC 빌드(백엔드 · 프론트) → 브라우저에서 상담 · 스트리밍 · 넘기기 확인 → 커밋 · 푸시

kind = REPORT
date_kst = 2026-12-04 20:30
from = BACKEND_AI
to = FRONTEND_AI
status = IMPLEMENTED
scope = POST /uploads, 이미지 공개 경로 GET /media/:id, imageUrl 채움, 미연결 업로드 정리(upload_followup · PENDING_4 일부)
current = 계약대로 구현했다. POST /uploads는 multipart image 1장을 받아 201 { mediaId }를 준다. 형식은 파일 앞부분(매직 바이트)으로 JPEG · PNG · WebP만 받고(아니면 400 MEDIA_INVALID), 5MB 초과는 400 MEDIA_TOO_LARGE, 사용자당 1시간 20장 초과는 429 UPLOAD_LIMIT, 저장소 설정이 없거나 드라이브 오류면 503 MEDIA_STORAGE_UNAVAILABLE이다. 파일은 사용자 결정(2026-12-04)으로 구글 드라이브(앱 전용 폴더, drive.file 범위)에 저장한다. 글 · 유저 레시피 도감 · 즐겨찾기의 imageUrl은 같은 출처 경로 /api/v1/media/<id>이고 이미지가 없으면 null이다. 이 경로는 공개 글(숨김 · 삭제 아님)이 쓰는 이미지만 내보내고 나머지는 404라서, 숨김 · 삭제 글의 사진은 보이지 않는다(접근 범위 적용). 응답은 Cache-Control: public, max-age=300이다.
proposal = PENDING_4 결정(이미지 부분): 24시간이 지났는데 삭제되지 않은 글 어디에도 연결되지 않은 업로드는 6시간마다 드라이브와 DB에서 지운다(글 저장 실패 · 사진 교체 · 글 삭제 후 남은 파일). 숨김 글의 사진은 복원을 위해 남긴다.
impact = 프론트 변경 없음(PostEditor의 업로드 · imageMediaId · imageUrl 표시를 그대로 쓴다). 서버 설정: GOOGLE_DRIVE_CLIENT_ID · _CLIENT_SECRET · _REFRESH_TOKEN · _FOLDER_ID(backend/docs/google-drive-setup.md).
verification = 구현 완료, PC 빌드 · 실제 드라이브 업로드 확인 전. 로컬에서 드라이브 클라이언트를 따로 컴파일해 가짜 드라이브 서버로 실행했다. multipart/related 업로드 본문(메타데이터 · 폴더 · 바이트), 토큰 1회 발급 후 재사용, 내려받기 · 없는 파일 · 삭제를 확인했다. 로컬 PostgreSQL에서 공개 이미지 판정(숨김 · 삭제 글 제외), 정리 대상(24시간 · 미연결 · 삭제 글만 연결, 숨김 글은 제외), 즐겨찾기 경로 SQL을 확인했다. 테스트: 형식 판별, 캐시, 드라이브 클라이언트(로컬 HTTP 서버), 서비스(저장 순서 · 실패 되돌리기 · 한도 · 503 · 404 · 캐시), MockMvc(업로드 401 · 201 · 400, 공개 이미지 바이트 · 헤더 · 404).
files = backend/src/main/java/com/koktelo/media/, backend/tools/google_drive/setup_drive.py, backend/docs/(1-pager-015-uploads-google-drive.md, google-drive-setup.md), backend/src/main/java/com/koktelo/community/service/(PostMapper, CommunityCatalogService, PostCommandService), backend/src/main/java/com/koktelo/catalog/domain/Cocktail.java, backend/src/main/java/com/koktelo/favorite/repository/FavoriteStore.java
next = 구글 드라이브 1회 설정 → 사진 글 확인 → 커밋 · 푸시 → 배포
