/** 디자인 비교 사이트 전용 커뮤니티 목 데이터 — 사용자 이름은 모두 가상이다 (실존 인물 없음). */
export type Board = '자유' | '레시피' | '질문' | '칼럼'
export type Role = '일반' | '전문가'

export interface Post {
  id: number
  board: Board
  title: string
  excerpt: string
  body: string[]
  author: string
  role: Role
  likes: number
  comments: number
  ago: string
  cocktail?: string
}

export interface Comment {
  author: string
  role: Role
  text: string
  ago: string
}

export const BOARDS: Board[] = ['자유', '레시피', '질문', '칼럼']

export const POSTS: Post[] = [
  {
    id: 1,
    board: '칼럼',
    title: '젓기 서른 번이 정답은 아니다',
    excerpt: '얼음의 크기와 온도에 따라 희석은 다르게 일어난다. 횟수보다 잔의 온도를 보자.',
    body: [
      '레시피에 적힌 "서른 번 젓기"는 출발점일 뿐이다. 냉동실에서 막 꺼낸 큰 얼음과 녹기 시작한 얼음은 같은 횟수에서도 전혀 다른 희석을 만든다.',
      '믹싱 글라스 바깥에 서리가 고르게 끼기 시작하면 멈출 때다. 손끝으로 잔의 온도를 느끼는 것이 횟수를 세는 것보다 정확하다.',
      '집에서는 얼음을 한 번 헹궈 표면의 성에를 없애고 쓰는 것만으로도 결과가 꽤 달라진다.',
    ],
    author: '느린손 바텐더',
    role: '전문가',
    likes: 214,
    comments: 32,
    ago: '2시간 전',
    cocktail: 'negroni',
  },
  {
    id: 2,
    board: '레시피',
    title: '유자청으로 만든 겨울 사워',
    excerpt: '시럽 대신 유자청 한 숟갈. 위스키 사워의 비율을 그대로 두고 단맛만 바꿨다.',
    body: ['버번 50 ml, 레몬즙 20 ml, 유자청 1큰술. 드라이 셰이크 후 얼음과 다시 흔든다.', '유자 껍질의 쓴맛이 비터스 역할을 해 줘서 따로 넣지 않았다.'],
    author: '라임한조각',
    role: '일반',
    likes: 96,
    comments: 14,
    ago: '5시간 전',
    cocktail: 'whiskey-sour',
  },
  {
    id: 3,
    board: '질문',
    title: '캄파리 없이 네그로니 느낌을 낼 수 있을까요?',
    excerpt: '집 근처에서 캄파리를 구하기 어려워요. 비슷한 쓴맛을 낼 대안이 있을까요?',
    body: ['아페롤은 있는데 너무 달아질까 걱정입니다. 비율을 바꾸면 될까요?'],
    author: '처음한잔',
    role: '일반',
    likes: 18,
    comments: 9,
    ago: '어제',
    cocktail: 'negroni',
  },
  {
    id: 4,
    board: '자유',
    title: '비 오는 날 혼자 만든 올드 패션드',
    excerpt: '각설탕이 녹는 동안 기다리는 시간이 좋다. 오늘은 오렌지 대신 귤껍질.',
    body: ['큰 얼음 틀을 새로 샀다. 녹는 속도가 확실히 느리다.'],
    author: '밤산책',
    role: '일반',
    likes: 57,
    comments: 6,
    ago: '어제',
    cocktail: 'old-fashioned',
  },
  {
    id: 5,
    board: '칼럼',
    title: '스프리츠는 순서가 맛을 바꾼다',
    excerpt: '탄산을 먼저 넣느냐 나중에 넣느냐. 같은 비율로 세 번 만들어 비교했다.',
    body: ['프로세코를 먼저 넣으면 아페롤이 아래로 가라앉으며 자연스럽게 섞인다.', '소다를 먼저 넣으면 거품이 빨리 꺼지고 쓴맛이 앞에 선다.'],
    author: '느린손 바텐더',
    role: '전문가',
    likes: 143,
    comments: 21,
    ago: '2일 전',
    cocktail: 'aperol-spritz',
  },
  {
    id: 6,
    board: '레시피',
    title: '콜드브루로 만든 에스프레소 마티니',
    excerpt: '머신이 없어도 된다. 대신 거품은 조금 덜 오른다.',
    body: ['콜드브루 원액 30 ml, 보드카 45 ml, 커피 리큐어 15 ml. 아주 세게 흔든다.'],
    author: '새벽세시',
    role: '일반',
    likes: 71,
    comments: 11,
    ago: '3일 전',
    cocktail: 'espresso-martini',
  },
]

export const COMMENTS: Comment[] = [
  { author: '라임한조각', role: '일반', text: '잔 바깥 서리를 기준으로 삼으니 훨씬 안정적이네요.', ago: '1시간 전' },
  { author: '바 카운터', role: '전문가', text: '얼음 헹구기는 정말 효과가 큽니다. 저도 매장에서 그렇게 해요.', ago: '40분 전' },
  { author: '처음한잔', role: '일반', text: '믹싱 글라스가 없으면 큰 컵으로 해도 될까요?', ago: '12분 전' },
]

export function findPost(id: string | undefined): Post {
  return POSTS.find((p) => String(p.id) === id) ?? (POSTS[0] as Post)
}

export const ME = {
  name: '라임한조각',
  role: '일반' as Role,
  since: '2026년 11월',
  bar: ['진', '화이트 럼', '라임즙', '설탕 시럽', '소다수', '캄파리', '스위트 베르무트', '민트'],
  favorites: ['negroni', 'mojito', 'daiquiri', 'espresso-martini'],
  stats: { posts: 12, reviews: 31, favorites: 4 },
}
