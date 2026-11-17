/**
 * Koktelo API 계약 (ADR-016) — 소유: Claude
 *
 * - 프로토타입 동안 MSW 핸들러(src/mocks)와 모든 화면이 이 타입을 따른다.
 * - 2단계에서 Spring DTO를 이 계약에 맞추고, 이후 OpenAPI 생성 타입으로 전환한다.
 * - 경로는 모두 `/api/v1` 접두사. 각 타입 위 주석의 `GET /...`가 해당 엔드포인트다.
 * - 바꾸고 싶으면 수정하지 말고 티켓 스레드에 REQUEST.
 *
 * 공통 규칙 (FEATURES.md §8)
 * - 성공: 아래 타입 그대로 (JSON, camelCase)
 * - 실패: ProblemDetail (`application/problem+json`)
 * - 목록: Page<T>, 쿼리 `page`(0부터) · `size`(기본 24)
 * - 평점: 0.5 ~ 5.0, 0.5 단위 (별점). 평균은 소수 1자리.
 * - 시간: ISO-8601 문자열 (예: "2026-11-17T15:20:00+09:00")
 */

/* ───────────────────────── 공통 ───────────────────────── */

export type Uuid = string
export type IsoDateTime = string
/** URL용 식별자: 영문 소문자-하이픈 (예: "old-fashioned") */
export type Slug = string

export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface PageQuery {
  page?: number
  size?: number
}

/** RFC 9457 + 확장 필드 code */
export interface ProblemDetail {
  type?: string
  title: string
  status: number
  detail?: string
  instance?: string
  /** 예: "UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND", "VALIDATION_FAILED", "AI_TIMEOUT" */
  code: string
  errors?: { field: string; message: string }[]
}

/** 기계 생성(AI) 값인지 사람이 검수한 값인지 */
export type ContentStatus = 'machine' | 'reviewed'

/* ───────────────────────── 사용자 · 인증 ───────────────────────── */

export type Role = 'member' | 'expert' | 'moderator' | 'admin'
export type ThemePref = 'system' | 'light' | 'dark'
export type QualityPref = 'auto' | 'liquid' | 'standard' | 'lite'

export interface UserSummary {
  id: Uuid
  handle: string
  displayName: string
  avatarUrl: string | null
  /** 현재 역할 */
  role: Role
  /** 전문가일 때 직함 (예: "바텐더 · 8년차"), 아니면 null */
  expertTitle: string | null
}

/** GET /auth/me (비로그인 401) · POST /auth/login · POST /auth/signup · GET|PATCH /me/settings */
export interface Me extends UserSummary {
  email: string
  bio: string | null
  themePref: ThemePref
  qualityPref: QualityPref
  createdAt: IsoDateTime
}

/** POST /auth/signup */
export interface SignupRequest {
  email: string
  /** 8자 이상 */
  password: string
  /** 영문 소문자 · 숫자 · 밑줄 3~20자 */
  handle: string
  displayName: string
}

/** POST /auth/login → Me · POST /auth/logout → 204 */
export interface LoginRequest {
  email: string
  password: string
}

/** PATCH /me/settings → Me */
export interface UpdateSettingsRequest {
  displayName?: string
  bio?: string | null
  themePref?: ThemePref
  qualityPref?: QualityPref
}

/* ───────────────────────── 카탈로그 (도감) ───────────────────────── */

export type CocktailSource = 'official' | 'community' | 'expert'
/** none: 게시판에만 / community: 도감에 커뮤니티 배지 / expert_verified: 전문가 검증 배지 */
export type Verification = 'none' | 'community' | 'expert_verified'
export type Alcoholic = 'alcoholic' | 'non_alcoholic' | 'optional'

export type FlavorKey =
  | 'sweet'
  | 'sour'
  | 'bitter'
  | 'strength'
  | 'fizz'
  | 'creamy'
  | 'fruity'
  | 'herbal'
/** 각 0 ~ 5 정수 */
export type FlavorProfile = Record<FlavorKey, number>

export interface Category {
  slug: Slug
  nameKo: string
  nameEn: string
}

export interface GlassType {
  slug: Slug
  nameKo: string
  nameEn: string
}

export type TagKind = 'flavor' | 'mood' | 'occasion' | 'season' | 'base'
export interface Tag {
  slug: Slug
  nameKo: string
  kind: TagKind
}

export type IngredientKind =
  | 'spirit'
  | 'liqueur'
  | 'wine'
  | 'beer'
  | 'mixer'
  | 'juice'
  | 'syrup'
  | 'bitters'
  | 'dairy'
  | 'garnish'
  | 'other'

export interface IngredientSummary {
  slug: Slug
  nameKo: string
  nameEn: string
  kind: IngredientKind
  imageUrl: string | null
}

export type MeasureUnit =
  | 'ml'
  | 'oz'
  | 'cl'
  | 'tsp'
  | 'tbsp'
  | 'dash'
  | 'part'
  | 'piece'
  | 'slice'
  | 'cup'
  | 'splash'
  | 'to_taste'
  | 'other'

export interface RatingSummary {
  /** 0.5 ~ 5.0, 리뷰 없으면 null */
  average: number | null
  count: number
}

/** 전문가 / 일반 분리 평점 */
export interface RatingSplit {
  expert: RatingSummary
  member: RatingSummary
}

/** 다른 칵테일을 가리킬 때 쓰는 최소 정보 */
export interface CocktailRef {
  slug: Slug
  nameKo: string
  nameEn: string
  imageUrl: string | null
}

/** 목록 카드용 */
export interface CocktailSummary extends CocktailRef {
  id: Uuid
  source: CocktailSource
  verification: Verification
  alcoholic: Alcoholic
  category: Category | null
  glass: GlassType | null
  ratings: RatingSplit
  favoriteCount: number
  /** 카드에 보일 대표 태그 최대 3개 */
  tags: Tag[]
  /** 비로그인이면 항상 false */
  isFavorite: boolean
}

export interface CocktailIngredientLine {
  ingredient: IngredientSummary
  amount: number | null
  unit: MeasureUnit | null
  /** ml 환산 가능할 때만 */
  amountMl: number | null
  /** 원문 계량 (예: "1 1/2 oz") */
  measureRaw: string | null
  isOptional: boolean
  note: string | null
  /** 로그인 사용자의 내 바에 있는지 (비로그인 false) */
  inMyBar: boolean
}

/** GET /cocktails/:slug */
export interface CocktailDetail extends CocktailSummary {
  nameKoStatus: ContentStatus
  instructionsKo: string
  instructionsKoStatus: ContentStatus
  instructionsEn: string | null
  /** 설명 한두 문장 (도감 소개문) */
  descriptionKo: string | null
  abvEstimate: number | null
  flavor: FlavorProfile | null
  flavorStatus: ContentStatus | null
  /** 모든 태그 */
  allTags: Tag[]
  ingredients: CocktailIngredientLine[]
  /** 커뮤니티 · 전문가 레시피 작성자 (official이면 null) */
  author: UserSummary | null
  /** 레시피 게시글 (community · expert) */
  recipePostId: Uuid | null
  /** 이 레시피를 검증한 전문가들 */
  verifiedBy: UserSummary[]
  variantOf: CocktailRef | null
  /** 로그인 사용자가 전문가이고 아직 검증 안 했으면 true */
  canVerify: boolean
  createdAt: IsoDateTime
}

export type CocktailSort = 'popular' | 'rating_expert' | 'rating_member' | 'name' | 'newest'

/**
 * GET /cocktails → Page<CocktailSummary>
 * 배열 값은 쉼표로 구분 (예: `tags=summer,party`).
 * flavor 범위는 `flavor=sweet:0-2,sour:3-5` 형식.
 */
export interface CocktailListQuery extends PageQuery {
  /** 한글 · 영문 이름, 재료명 부분 일치 */
  q?: string
  category?: Slug
  glass?: Slug
  alcoholic?: Alcoholic
  /** 기본: official + expert + community(verification ≠ none) 전부 */
  source?: CocktailSource[]
  tags?: Slug[]
  /** 모두 포함하는 칵테일 */
  ingredients?: Slug[]
  /** 베이스 술 재료 slug (예: gin) */
  base?: Slug
  /** 로그인 사용자의 내 바로 지금 만들 수 있는 것만 */
  makeable?: boolean
  flavor?: Partial<Record<FlavorKey, [min: number, max: number]>>
  sort?: CocktailSort
}

/** GET /cocktails/today — 날짜 기준 고정 */
export interface TodayCocktail {
  date: string
  cocktail: CocktailDetail
}
/** GET /cocktails/random → CocktailDetail */

/** GET /meta/filters */
export interface FilterMeta {
  categories: Category[]
  glasses: GlassType[]
  tags: Tag[]
  /** 베이스 술 후보 (spirit 중 대표) */
  bases: IngredientSummary[]
}

/** GET /ingredients?q=&kind=&page=&size= → Page<IngredientSummary> */
export interface IngredientListQuery extends PageQuery {
  q?: string
  kind?: IngredientKind
}

/* ───────────────────────── 리뷰 · 전문가 노트 · 페어링 ───────────────────────── */

export interface Review {
  id: Uuid
  cocktailSlug: Slug
  author: UserSummary
  /** 작성 당시 역할 → 전문가/일반 평점 분리의 기준 */
  authorRole: Role
  rating: number
  body: string | null
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
  isMine: boolean
}

/**
 * GET /cocktails/:slug/reviews?role=expert|member&page= → Page<Review>
 * GET /cocktails/:slug/reviews/me → Review (없으면 404)
 * PUT /cocktails/:slug/reviews/me → Review · DELETE → 204
 */
export interface UpsertReviewRequest {
  rating: number
  body?: string | null
}

export type NoteKind = 'tip' | 'variation' | 'history' | 'technique' | 'substitution'

/**
 * GET /cocktails/:slug/notes → ExpertNote[] (추천순)
 * POST /cocktails/:slug/notes (expert 이상) → ExpertNote
 * DELETE /notes/:id → 204 · PUT|DELETE /notes/:id/upvote → { upvoteCount, upvotedByMe }
 */
export interface ExpertNote {
  id: Uuid
  cocktailSlug: Slug
  author: UserSummary
  authorRole: Role
  kind: NoteKind
  /** 마크다운 */
  body: string
  upvoteCount: number
  upvotedByMe: boolean
  canDelete: boolean
  createdAt: IsoDateTime
}

export interface CreateNoteRequest {
  kind: NoteKind
  body: string
}

export interface UpvoteState {
  upvoteCount: number
  upvotedByMe: boolean
}

export interface MealSummary {
  id: Uuid
  nameKo: string
  nameEn: string
  imageUrl: string | null
  category: string | null
  area: string | null
}

/** GET /meals/:id */
export interface MealDetail extends MealSummary {
  instructionsKo: string
  ingredients: { nameKo: string; nameEn: string; measure: string | null }[]
  youtubeUrl: string | null
}

/**
 * GET /cocktails/:slug/pairings → FoodPairing[]
 * POST /cocktails/:slug/pairings/generate → AiJobCreated (결과: AiJob<FoodPairing[]>)
 */
export interface FoodPairing {
  id: Uuid
  foodNameKo: string
  foodNameEn: string | null
  reasonKo: string
  source: 'ai' | 'expert' | 'community'
  meal: MealSummary | null
  author: UserSummary | null
}

/** GET /cocktails/:slug/related-posts → PostSummary[] (최대 6) */

/* ───────────────────────── 추천 · AI 작업 ───────────────────────── */

export interface RecommendItem {
  cocktail: CocktailSummary
  /** 0 ~ 1 */
  score: number
  /** 사람이 읽는 근거 (예: "상큼한 분위기와 맛 프로필이 비슷해요") */
  reasons: string[]
  /** 재료 추천에서만 의미 있음 */
  matchedCount: number
  requiredCount: number
  missing: IngredientSummary[]
}

/** POST /recommend/ingredients */
export interface IngredientRecommendRequest {
  ingredientSlugs: Slug[]
}
export interface IngredientRecommendResponse {
  makeableNow: RecommendItem[]
  missingOne: RecommendItem[]
  missingTwo: RecommendItem[]
}

/** POST /recommend/text */
export interface TextRecommendRequest {
  query: string
}
export interface TextRecommendResponse {
  interpretedTags: Tag[]
  items: RecommendItem[]
}

/** POST /recommend/image (multipart/form-data, 필드명 `image`) → AiJobCreated (결과: AiJob<ImageMoodResult>) */
export interface ImageMoodResult {
  moodTags: Tag[]
  descriptionKo: string
  flavorTarget: Partial<FlavorProfile>
  items: RecommendItem[]
}

export type AiTask = 'image_mood' | 'pairing_regen'
export type AiJobStatus = 'queued' | 'running' | 'done' | 'failed'
/** 화면에 단계 표시용 */
export type AiJobStage = 'upload' | 'analyze' | 'match' | 'generate' | 'finalize'

export interface AiJobCreated {
  jobId: Uuid
}

/** GET /ai/jobs/:id — 1초 간격 폴링 */
export interface AiJob<T> {
  id: Uuid
  task: AiTask
  status: AiJobStatus
  /** 0 ~ 1 */
  progress: number
  stage: AiJobStage | null
  result: T | null
  error: ProblemDetail | null
  /** AI 실패로 규칙 기반 결과를 줬으면 true → 화면에 "AI 미사용 결과" 표시 */
  usedFallback: boolean
}

/* ───────────────────────── 내 정보 ───────────────────────── */

/** GET /me/bar → IngredientSummary[] · PUT /me/bar → IngredientSummary[] */
export interface UpdateBarRequest {
  ingredientSlugs: Slug[]
}

/** GET /me/favorites?page= → Page<CocktailSummary> · PUT|DELETE /me/favorites/:slug → FavoriteState */
export interface FavoriteState {
  isFavorite: boolean
  favoriteCount: number
}

/* ───────────────────────── 커뮤니티 ───────────────────────── */

export type BoardKind = 'general' | 'qna' | 'recipe' | 'column' | 'notice'
export type WritePolicy = 'member' | 'expert' | 'admin'

/** GET /boards → Board[] */
export interface Board {
  slug: Slug
  name: string
  kind: BoardKind
  description: string
  writePolicy: WritePolicy
  /** 현재 사용자가 글을 쓸 수 있는지 */
  canWrite: boolean
  postCount: number
}

export interface BoardRef {
  slug: Slug
  name: string
  kind: BoardKind
}

export interface PostSummary {
  id: Uuid
  board: BoardRef
  title: string
  /** 본문 앞부분 평문 120자 */
  excerpt: string
  author: UserSummary
  authorRole: Role
  imageUrl: string | null
  likeCount: number
  commentCount: number
  /** qna 게시판에서 전문가 답변이 달렸는지 */
  hasExpertAnswer: boolean
  /** recipes 게시판: 연결된 칵테일 */
  recipeCocktail: CocktailRef | null
  mentionedCocktails: CocktailRef[]
  isPinned: boolean
  createdAt: IsoDateTime
}

export type PostSort = 'latest' | 'popular' | 'expert'

/** GET /posts?board=&sort=&expertOnly=&q=&cocktail=&page=&size= → Page<PostSummary> */
export interface PostListQuery extends PageQuery {
  board?: Slug
  sort?: PostSort
  /** 전문가가 쓴 글만 */
  expertOnly?: boolean
  q?: string
  /** 이 칵테일을 언급 · 연결한 글만 */
  cocktail?: Slug
}

/** GET /posts/:id */
export interface PostDetail extends PostSummary {
  /** 마크다운 */
  body: string
  likedByMe: boolean
  canEdit: boolean
  canDelete: boolean
  /** moderator · admin: 숨김 처리 가능 */
  canModerate: boolean
  status: 'published' | 'hidden'
  updatedAt: IsoDateTime
}

/** POST /posts → PostDetail · PATCH /posts/:id → PostDetail · DELETE /posts/:id → 204 */
export interface CreatePostRequest {
  boardSlug: Slug
  title: string
  body: string
  imageMediaId?: Uuid | null
  mentionedCocktailSlugs?: Slug[]
}
export type UpdatePostRequest = Partial<Omit<CreatePostRequest, 'boardSlug'>>

/** PUT|DELETE /posts/:id/like */
export interface LikeState {
  likeCount: number
  likedByMe: boolean
}

/**
 * GET /posts/:id/comments → Comment[] (qna: 전문가 답변 먼저, 그다음 오래된 순)
 * POST /posts/:id/comments → Comment · DELETE /comments/:id → 204
 */
export interface Comment {
  id: Uuid
  postId: Uuid
  author: UserSummary
  authorRole: Role
  /** 삭제되면 body는 빈 문자열, deleted true ("삭제된 댓글입니다" 표시) */
  body: string
  deleted: boolean
  /** qna 게시판의 전문가 댓글 */
  isExpertAnswer: boolean
  canDelete: boolean
  createdAt: IsoDateTime
}

export interface CreateCommentRequest {
  body: string
}

export interface RecipeIngredientInput {
  /** 재료 사전에 있으면 slug, 없으면 null + freeTextKo */
  ingredientSlug: Slug | null
  freeTextKo?: string
  amount: number | null
  unit: MeasureUnit | null
  isOptional: boolean
  note?: string
}

/** POST /recipes → { post, cocktail } (recipes 게시판 글 + community 칵테일 동시 생성) */
export interface CreateRecipeRequest {
  /** 게시글 제목 */
  title: string
  /** 게시글 본문(소개 · 이야기), 마크다운 */
  body: string
  nameKo: string
  nameEn?: string
  descriptionKo?: string
  glassSlug: Slug | null
  categorySlug: Slug | null
  alcoholic: Alcoholic
  ingredients: RecipeIngredientInput[]
  instructionsKo: string
  imageMediaId?: Uuid | null
  variantOfSlug?: Slug | null
  tagSlugs?: Slug[]
}
export interface CreateRecipeResponse {
  post: PostDetail
  cocktail: CocktailDetail
}

/** POST /recipes/:cocktailSlug/verify (expert) → CocktailDetail */

/* ───────────────────────── 전문가 · 관리 ───────────────────────── */

export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn'

export interface ExpertClaim {
  /** 예: "호텔 바 헤드 바텐더" */
  title: string
  careerYears: number
  /** 예: ["클래식", "티키", "위스키"] */
  specialties: string[]
  /** 예: ["조주기능사"] */
  certifications: string[]
  affiliation?: string | null
  /** 자기소개 */
  intro: string
}

/**
 * POST /expert-applications (member) → ExpertApplication
 * GET /expert-applications/me → ExpertApplication | null
 * GET /admin/expert-applications?status=&page= (admin) → Page<ExpertApplication>
 * POST /admin/expert-applications/:id/approve · /reject (admin, body: ReviewApplicationRequest) → ExpertApplication
 */
export interface ExpertApplication {
  id: Uuid
  applicant: UserSummary
  status: ApplicationStatus
  claim: ExpertClaim
  reviewNote: string | null
  createdAt: IsoDateTime
  reviewedAt: IsoDateTime | null
}

export interface ReviewApplicationRequest {
  note?: string
}

/** PATCH /admin/posts/:id (moderator 이상) → PostDetail */
export interface ModeratePostRequest {
  status: 'published' | 'hidden'
}

/* ───────────────────────── 업로드 ───────────────────────── */

/** POST /uploads (multipart/form-data, 필드명 `file`, 이미지 ≤ 5MB) */
export interface UploadedMedia {
  id: Uuid
  url: string
  width: number
  height: number
}
