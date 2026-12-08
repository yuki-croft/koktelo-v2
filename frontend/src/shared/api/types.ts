export type Role = 'member' | 'admin' | 'master'
/** 게시판 키. recipes · questions에 관리자가 이어서 추가한다 (1-Pager 017) */
export type Board = string
export type BoardKind = 'recipe' | 'general'
export type Theme = 'system' | 'light' | 'dark'
export type Source = 'official' | 'community'

export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ProblemDetail {
  status: number
  title?: string
  detail?: string
  code?: string
  retryAfterSeconds?: number
  state?: string
  errors?: { field: string; message: string }[]
  /** ACCOUNT_SUSPENDED: 남은 날(올림)과 정지 종료 시각 (1-Pager 017) */
  remainingDays?: number
  suspendedUntil?: string
}

export interface Me {
  id: string
  nickname: string
  email: string
  role: Role
  joinedAt: string
  marketingAgreed: boolean
}

export interface AuthResponse {
  accessToken: string
  user: Me
}

export interface TaxonomyItem {
  slug: string
  name: string
}

export interface CatalogFilters {
  categories: TaxonomyItem[]
  ingredientCategories: TaxonomyItem[]
}

export interface Ingredient {
  slug: string
  name: string
  nameEn?: string
  category: TaxonomyItem
  imageUrl: string | null
  description: string | null
}

export interface CocktailSummary {
  slug: string
  name: string
  nameEn?: string
  source: Source
  category: TaxonomyItem | null
  abv: number | null
  /** 공식 칵테일 도수는 재료 도수와 계량으로 계산한 추정값이다(희석 미반영). */
  abvEstimated: boolean
  imageUrl: string | null
  isFavorite: boolean
}

export interface CocktailDetail extends CocktailSummary {
  description: string | null
  ingredients: { ingredient: Ingredient; measure: string }[]
  instructions: string[]
  recipePostId: string | null
}

export type FavoriteSummary = { name: string; imageUrl: string | null } & (
  | { kind: 'cocktail'; slug: string }
  | { kind: 'recipe'; postId: string; catalogSlug: string | null }
)

export interface Author {
  id: string
  nickname: string
}

export interface PostSummary {
  id: string
  board: Board
  title: string
  excerpt: string
  author: Author
  imageUrl: string | null
  createdAt: string
  likeCount: number
  commentCount: number
  catalogSlug: string | null
}

export interface RecipeInput {
  name: string
  categorySlug: string
  abv: number | null
  ingredients: { ingredientSlug: string; amount: number; unit: string }[]
  instructions: string[]
}

export interface PostInput {
  board: Board
  title: string
  body: string
  imageMediaId: string | null
  recipe: RecipeInput | null
}

export interface PostDetail extends PostSummary {
  body: string
  likedByMe: boolean
  isRecipeFavorite: boolean
  canEdit: boolean
  canRegister: boolean
  imageMediaId: string | null
  recipe:
    | (Omit<RecipeInput, 'ingredients'> & {
        ingredients: (RecipeInput['ingredients'][number] & { ingredientName?: string })[]
        /** EXAONE이 재료 · 분량으로 계산한 추정 도수 (1-Pager 017) */
        abvEstimated: boolean
        /** EXAONE이 추정값을 다시 계산하는 중 (작성자가 비워 두고 저장한 직후, 1-Pager 018부터 abv는 공식 추정값으로 채워져 있다) */
        abvPending: boolean
        /** AI가 글 · 레시피의 욕설을 찾아 *로 가렸다 (1-Pager 018) */
        censored: boolean
      })
    | null
}

export interface Comment {
  id: string
  author: Author
  body: string
  createdAt: string
  canEdit: boolean
}

export interface Notification {
  id: string
  title: string
  description: string
  targetPath: string | null
  createdAt: string
  read: boolean
}

export type TicketState = 'open' | 'in_progress' | 'resolved'
export type AiReplyState = 'pending' | 'complete' | 'failed'

export interface TicketSummary {
  id: string
  title: string
  state: TicketState
  aiReplyState: AiReplyState
  createdAt: string
}

export interface Ticket extends TicketSummary {
  body: string
  author: Author
  comments: { id: string; source: 'ai' | 'staff'; body: string; createdAt: string }[]
}

export interface ChatSummary {
  id: string
  title: string
  ticketId: string | null
  lastMessage: string | null
  updatedAt: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

export interface Chat {
  id: string
  title: string
  ticketId: string | null
  messages: ChatMessage[]
}

export interface SupportStatistics {
  totalTickets: number
  unclassifiedCount: number
  groups: { id: string; title: string; summary: string; ticketCount: number }[]
}

/** 게시판 여론 통계(1-Pager 023) */
export type Sentiment = 'positive' | 'neutral' | 'negative'

export interface SentimentCount {
  positive: number
  neutral: number
  negative: number
}

export interface BoardOpinions {
  totalPosts: number
  unclassifiedCount: number
  sentiment: SentimentCount
  topics: ({ id: string; title: string; summary: string; postCount: number } & SentimentCount)[]
}

export interface TopicPost {
  id: string
  board: string
  title: string
  authorNickname: string
  sentiment: Sentiment | null
  createdAt: string
}

export interface Report {
  id: string
  postId: string
  postTitle: string
  reason: string
  createdAt: string
  state: 'open' | 'dismissed' | 'actioned'
}

export interface AdminReportDetail {
  id: string
  postId: string
  reason: string
  state: Report['state']
  createdAt: string
  handledAt: string | null
  postStatus: 'visible' | 'hidden' | 'deleted'
  currentTitle: string
  snapshotStatus: 'captured' | 'missing' | 'purged'
  snapshot: {
    title: string
    body: string
    imageMediaId: string | null
    recipe: PostDetail['recipe']
    capturedAt: string
  } | null
}

export interface ManagedPost extends PostSummary {
  hidden: boolean
}

export interface ManagedBoard {
  key: Board
  kind: BoardKind
  name: string
  description: string
  enabled: boolean
}

export interface ManagedUser extends Me {
  status: 'active' | 'suspended' | 'banned'
  suspendedUntil: string | null
}

export interface ModerationAction {
  id: string
  action: string
  reason: string
  createdAt: string
}
