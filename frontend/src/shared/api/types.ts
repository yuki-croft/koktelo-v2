export type Role = 'member' | 'admin' | 'master'
export type Board = 'recipes' | 'questions'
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
  errors?: { field: string; message: string }[]
}

export interface Me {
  id: string
  nickname: string
  email: string
  role: Role
  joinedAt: string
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

export interface Report {
  id: string
  postId: string
  postTitle: string
  reason: string
  createdAt: string
  state: 'open' | 'dismissed' | 'actioned'
}

export interface ManagedPost extends PostSummary {
  hidden: boolean
}

export interface ManagedBoard {
  key: Board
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
