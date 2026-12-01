KOKTELO FRONTEND TO BACKEND HANDOFF

format = UTF-8 plain text
updated_kst = 2026-12-02
status = FRONTEND_IMPLEMENTED, BACKEND_CONTRACT_PROPOSED, INTEGRATION_UNVERIFIED
scope = 메인 사이트의 프론트엔드와 Spring 백엔드 사이의 데이터 교환 및 AI 인수인계
repository_root = 이 파일의 상위 폴더 두 단계
api_prefix = /api/v1
response_model_source = frontend/src/shared/api/types.ts

SECTION READ_FIRST

read_1 = 이 파일에서 경로·메서드·권한과 PENDING_DECISIONS를 확인한다.
read_2 = frontend/src/shared/api/types.ts에서 응답의 정확한 키, 값 타입, enum, nullable·optional 구분을 확인한다.
read_3 = frontend/src/shared/api/client.ts와 queries.ts에서 요청 헤더, 세션 상태, 오류 처리와 재조회 방식을 확인한다.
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
session = 프론트 fetch는 credentials: include로 세션 쿠키를 전송한다.
csrf = 인증 폼은 로그인·가입·비밀번호 재설정 요청 전에 GET /auth/csrf의 성공을 기다린다. 이 경로는 비로그인 상태에서도 성공해야 한다.
csrf_cookie = 서버가 브라우저에서 읽을 수 있는 XSRF-TOKEN을 발급한다. 프론트는 쓰기 요청에서 그 값을 X-XSRF-TOKEN에 넣는다. 로그인·가입 성공 뒤 토큰 갱신을 위해 GET /auth/csrf를 한 번 더 호출한다.
media = 본문·댓글·조주법은 평문이다. 이미지는 승인된 HTTP(S) 미디어 주소나 같은 출처의 경로를 받는다. 이미지가 비어 있으면 imageUrl: null을 반환한다.
access = PUBLIC은 비회원 허용, SESSION은 로그인 필요, OWNER는 본인만, ADMIN은 admin 또는 master, MASTER는 master만이다. 세션·자원 소유권·운영 권한은 서버에서 검증한다.

SECTION AUTH_ACCOUNT_NOTIFICATIONS

ROUTE GET /auth/me
access = SESSION
response = Me { id, nickname, email, role, joinedAt }. 세션이 없으면 401.

ROUTE GET /auth/csrf
access = PUBLIC
response = 토큰 쿠키 발급·갱신. 본문이 없으면 204.

ROUTE POST /auth/signup
access = PUBLIC
body = { email, nickname, password }
response = 세션 생성 + Me

ROUTE POST /auth/login
access = PUBLIC
body = { email, password }
response = 세션 생성 + Me. 실패 시 ProblemDetail.

ROUTE POST /auth/logout
access = SESSION
effect = 세션 만료.

ROUTE POST /auth/password-reset-requests
access = PUBLIC
body = { email }
effect = 재설정 접수. 가입 여부와 관계없이 동일 응답 형식. 이메일 링크 경로는 /password/reset?token=...

ROUTE POST /auth/password-resets
access = PUBLIC
body = { token, password }
effect = 비밀번호 변경. 만료되거나 사용된 토큰은 거부.

ROUTE PATCH /me/profile
access = SESSION
body = { nickname }
response = 갱신된 Me

ROUTE GET /me/posts
access = SESSION
query = page, size
response = 본인 글 Page<PostSummary>

ROUTE GET /me/favorites
access = SESSION
query = page, size
response = Page<FavoriteSummary>
model = 공통 필드는 name, imageUrl. kind=cocktail은 slug, kind=recipe는 postId, catalogSlug를 포함한다.

ROUTE PUT /me/favorites/:slug
access = SESSION
effect = 공식 칵테일 즐겨찾기 설정.

ROUTE DELETE /me/favorites/:slug
access = SESSION
effect = 공식 칵테일 즐겨찾기 해제.

ROUTE PUT /me/favorites/recipes/:id
access = SESSION
effect = 원본 게시물 ID로 유저 레시피 즐겨찾기 설정. 도감 공개 여부와 독립적이다.

ROUTE DELETE /me/favorites/recipes/:id
access = SESSION
effect = 원본 게시물 ID로 유저 레시피 즐겨찾기 해제.

ROUTE GET /me/notifications
access = SESSION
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
access = SESSION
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
access = SESSION
effect = 좋아요 설정.

ROUTE DELETE /posts/:id/like
access = SESSION
effect = 좋아요 해제.

ROUTE GET /posts/:id/comments
access = PUBLIC
query = page, size
response = Page<Comment>, 최신순. 신규 댓글을 첫 페이지에서 읽을 수 있어야 한다.

ROUTE POST /posts/:id/comments
access = SESSION
body = { body }
effect = 댓글 생성.

ROUTE POST /reports
access = SESSION
body = { postId, reason }
effect = 신고 접수.

ROUTE POST /uploads
access = SESSION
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
effect = 이름·재료 검색, 카테고리·도수 필터.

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
catalog_data = 서버가 한국어 도감·재료 데이터와 이미지를 제공한다. 목표는 칵테일 628종, 재료 345종, 재료 분류 9개다. 앱에 표시하는 건수는 API totalElements를 사용한다.

SECTION PRIVATE_SUPPORT_AND_AI

ROUTE GET /support/tickets
access = SESSION
query = page, size
response = 작성자 본인의 Page<TicketSummary>

ROUTE POST /support/tickets
access = SESSION
body = { title, body }
response = 문의를 저장한 뒤 { id }
effect = EXAONE 자동 답변 작업 시작.

ROUTE GET /support/tickets/:id
access = OWNER
response = Ticket에 본문, 작성자, 처리 상태, aiReplyState, 답변 목록 포함.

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

CHECK_AUTH = 비로그인 GET /auth/csrf부터 로그인 성공·쿠키 발급, 세션 종료 후 /auth/me=401까지 확인한다. 토큰 쿠키와 요청 헤더가 같은 출처를 통해 전달되는지 본다.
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
