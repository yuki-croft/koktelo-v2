/**
 * 디자인 비교 사이트 전용 목 데이터 — 기능 없이 화면만 보기 위한 정적 데이터 (ADR-018).
 * 사진은 TheCocktailDB 공개 이미지 URL만 쓴다(파일을 저장소에 넣지 않는다). 문장은 직접 쓴 요약이다.
 */
export interface Ingredient {
  name: string
  /** 계량 가능한 양 (ml) — 비율 표현에 쓴다. 없으면 장식 · 소량 */
  ml?: number
  amount: string
}

export interface Step {
  text: string
  /** 시연용 시간 (초) — 실제 제조 시간을 보장하지 않는다 */
  sec: number
}

export type TasteKey = 'sweet' | 'sour' | 'bitter' | 'strength' | 'fresh'

export interface Cocktail {
  slug: string
  ko: string
  en: string
  era: string
  place: string
  photo: string
  base: string
  abv: number
  ml: number
  glass: string
  taste: Record<TasteKey, number>
  moods: string[]
  ingredients: Ingredient[]
  steps: Step[]
  note: string
  rating: number
  reviews: number
}

const IMG = 'https://www.thecocktaildb.com/images/media/drink/'

export const TASTE_LABEL: Record<TasteKey, string> = {
  sweet: '단맛',
  sour: '신맛',
  bitter: '쓴맛',
  strength: '도수감',
  fresh: '청량감',
}

export const COCKTAILS: Cocktail[] = [
  {
    slug: 'negroni',
    ko: '네그로니',
    en: 'Negroni',
    era: '1919',
    place: '피렌체',
    photo: `${IMG}qgdu971561574065.jpg`,
    base: '진',
    abv: 24,
    ml: 90,
    glass: '올드 패션드 잔',
    taste: { sweet: 3, sour: 1, bitter: 4, strength: 4, fresh: 1 },
    moods: ['식전', '쌉쌀한', '천천히'],
    ingredients: [
      { name: '진', ml: 30, amount: '30 ml' },
      { name: '캄파리', ml: 30, amount: '30 ml' },
      { name: '스위트 베르무트', ml: 30, amount: '30 ml' },
      { name: '오렌지 껍질', amount: '1조각' },
    ],
    steps: [
      { text: '잔에 큰 얼음 하나를 넣는다.', sec: 5 },
      { text: '진, 캄파리, 베르무트를 같은 양씩 붓는다.', sec: 15 },
      { text: '바 스푼으로 서른 번 젓는다.', sec: 30 },
      { text: '오렌지 껍질을 비틀어 향을 뿌린다.', sec: 5 },
    ],
    note: '아메리카노에 소다 대신 진을 넣어 달라던 한 손님에게서 시작됐다고 전해진다.',
    rating: 4.6,
    reviews: 128,
  },
  {
    slug: 'mojito',
    ko: '모히토',
    en: 'Mojito',
    era: '1930년대',
    place: '아바나',
    photo: `${IMG}metwgh1606770327.jpg`,
    base: '럼',
    abv: 10,
    ml: 240,
    glass: '하이볼 잔',
    taste: { sweet: 3, sour: 3, bitter: 0, strength: 2, fresh: 5 },
    moods: ['여름', '가볍게', '상쾌한'],
    ingredients: [
      { name: '화이트 럼', ml: 50, amount: '50 ml' },
      { name: '라임즙', ml: 25, amount: '25 ml' },
      { name: '설탕 시럽', ml: 15, amount: '15 ml' },
      { name: '소다수', ml: 150, amount: '150 ml' },
      { name: '민트', amount: '잎 8장' },
    ],
    steps: [
      { text: '잔 바닥에서 민트와 시럽을 가볍게 누른다.', sec: 10 },
      { text: '라임즙과 럼을 붓고 잘게 부순 얼음을 채운다.', sec: 15 },
      { text: '소다수로 채우고 아래에서 위로 한 번 섞는다.', sec: 10 },
    ],
    note: '민트는 짓이기지 않는다. 향만 깨우면 쓴맛이 나오지 않는다.',
    rating: 4.4,
    reviews: 342,
  },
  {
    slug: 'margarita',
    ko: '마가리타',
    en: 'Margarita',
    era: '1940년대',
    place: '멕시코',
    photo: `${IMG}5noda61589575158.jpg`,
    base: '테킬라',
    abv: 27,
    ml: 90,
    glass: '쿠프 잔',
    taste: { sweet: 2, sour: 4, bitter: 0, strength: 4, fresh: 3 },
    moods: ['파티', '새콤한', '짭짤한'],
    ingredients: [
      { name: '테킬라', ml: 50, amount: '50 ml' },
      { name: '트리플 섹', ml: 20, amount: '20 ml' },
      { name: '라임즙', ml: 20, amount: '20 ml' },
      { name: '소금', amount: '잔 테두리' },
    ],
    steps: [
      { text: '잔 테두리를 라임으로 적시고 소금을 묻힌다.', sec: 10 },
      { text: '셰이커에 재료와 얼음을 넣는다.', sec: 10 },
      { text: '열 초 동안 세게 흔든다.', sec: 10 },
      { text: '얼음을 걸러 잔에 따른다.', sec: 5 },
    ],
    note: '소금은 테두리 반쪽에만. 마시는 사람이 고를 수 있게.',
    rating: 4.5,
    reviews: 276,
  },
  {
    slug: 'old-fashioned',
    ko: '올드 패션드',
    en: 'Old Fashioned',
    era: '19세기',
    place: '미국',
    photo: `${IMG}vrwquq1478252802.jpg`,
    base: '위스키',
    abv: 32,
    ml: 65,
    glass: '올드 패션드 잔',
    taste: { sweet: 3, sour: 0, bitter: 2, strength: 5, fresh: 0 },
    moods: ['밤', '묵직한', '혼자'],
    ingredients: [
      { name: '버번 위스키', ml: 60, amount: '60 ml' },
      { name: '각설탕', amount: '1개' },
      { name: '앙고스투라 비터스', ml: 2, amount: '2 대시' },
      { name: '물', ml: 3, amount: '한 방울' },
    ],
    steps: [
      { text: '각설탕에 비터스와 물을 떨어뜨려 녹인다.', sec: 15 },
      { text: '큰 얼음을 넣고 위스키를 붓는다.', sec: 10 },
      { text: '천천히 저어 차갑게 한다.', sec: 25 },
    ],
    note: '칵테일이라는 말이 처음 가리키던 형태 그대로의 술.',
    rating: 4.7,
    reviews: 198,
  },
  {
    slug: 'daiquiri',
    ko: '다이키리',
    en: 'Daiquiri',
    era: '1900년대',
    place: '쿠바',
    photo: `${IMG}mrz9091589574515.jpg`,
    base: '럼',
    abv: 22,
    ml: 85,
    glass: '쿠프 잔',
    taste: { sweet: 2, sour: 4, bitter: 0, strength: 3, fresh: 4 },
    moods: ['산뜻한', '식전', '간단한'],
    ingredients: [
      { name: '화이트 럼', ml: 60, amount: '60 ml' },
      { name: '라임즙', ml: 15, amount: '15 ml' },
      { name: '설탕 시럽', ml: 10, amount: '10 ml' },
    ],
    steps: [
      { text: '재료를 얼음과 함께 셰이커에 넣는다.', sec: 10 },
      { text: '서리가 낄 때까지 흔든다.', sec: 12 },
      { text: '차갑게 둔 잔에 걸러 따른다.', sec: 5 },
    ],
    note: '재료 세 가지. 그래서 바텐더의 손이 가장 잘 드러난다.',
    rating: 4.3,
    reviews: 154,
  },
  {
    slug: 'manhattan',
    ko: '맨해튼',
    en: 'Manhattan',
    era: '1880년대',
    place: '뉴욕',
    photo: `${IMG}yk70e31606771240.jpg`,
    base: '위스키',
    abv: 30,
    ml: 90,
    glass: '쿠프 잔',
    taste: { sweet: 3, sour: 0, bitter: 2, strength: 5, fresh: 0 },
    moods: ['밤', '클래식', '묵직한'],
    ingredients: [
      { name: '라이 위스키', ml: 60, amount: '60 ml' },
      { name: '스위트 베르무트', ml: 30, amount: '30 ml' },
      { name: '앙고스투라 비터스', amount: '2 대시' },
      { name: '체리', amount: '1개' },
    ],
    steps: [
      { text: '믹싱 글라스에 얼음과 재료를 넣는다.', sec: 10 },
      { text: '서른 번 젓는다.', sec: 30 },
      { text: '걸러 따르고 체리를 넣는다.', sec: 8 },
    ],
    note: '위스키와 베르무트 2:1. 비율이 곧 레시피다.',
    rating: 4.5,
    reviews: 167,
  },
  {
    slug: 'dry-martini',
    ko: '드라이 마티니',
    en: 'Dry Martini',
    era: '20세기 초',
    place: '뉴욕',
    photo: `${IMG}6ck9yi1589574317.jpg`,
    base: '진',
    abv: 32,
    ml: 70,
    glass: '마티니 잔',
    taste: { sweet: 0, sour: 0, bitter: 2, strength: 5, fresh: 2 },
    moods: ['클래식', '드라이', '식전'],
    ingredients: [
      { name: '진', ml: 60, amount: '60 ml' },
      { name: '드라이 베르무트', ml: 10, amount: '10 ml' },
      { name: '올리브', amount: '1개' },
    ],
    steps: [
      { text: '믹싱 글라스에 얼음, 진, 베르무트를 넣는다.', sec: 10 },
      { text: '아주 차가워질 때까지 젓는다.', sec: 30 },
      { text: '걸러 따르고 올리브를 넣는다.', sec: 6 },
    ],
    note: '베르무트를 얼마나 줄이느냐로 오래 논쟁해 온 잔.',
    rating: 4.2,
    reviews: 121,
  },
  {
    slug: 'whiskey-sour',
    ko: '위스키 사워',
    en: 'Whiskey Sour',
    era: '1870년대',
    place: '미국',
    photo: `${IMG}hbkfsh1589574990.jpg`,
    base: '위스키',
    abv: 18,
    ml: 105,
    glass: '올드 패션드 잔',
    taste: { sweet: 3, sour: 4, bitter: 1, strength: 3, fresh: 2 },
    moods: ['새콤한', '부드러운', '처음'],
    ingredients: [
      { name: '버번 위스키', ml: 60, amount: '60 ml' },
      { name: '레몬즙', ml: 25, amount: '25 ml' },
      { name: '설탕 시럽', ml: 20, amount: '20 ml' },
      { name: '레몬 조각', amount: '1개' },
    ],
    steps: [
      { text: '얼음 없이 먼저 세게 흔든다.', sec: 10 },
      { text: '얼음을 넣고 다시 흔든다.', sec: 10 },
      { text: '얼음 위로 걸러 따르고 레몬을 얹는다.', sec: 8 },
    ],
    note: '위스키가 처음이라면 여기서 시작하기 좋다.',
    rating: 4.4,
    reviews: 205,
  },
  {
    slug: 'aperol-spritz',
    ko: '아페롤 스프리츠',
    en: 'Aperol Spritz',
    era: '1950년대',
    place: '베네토',
    photo: `${IMG}iloasq1587661955.jpg`,
    base: '아페롤',
    abv: 9,
    ml: 200,
    glass: '와인 잔',
    taste: { sweet: 3, sour: 1, bitter: 3, strength: 1, fresh: 5 },
    moods: ['낮술', '가볍게', '여름'],
    ingredients: [
      { name: '프로세코', ml: 90, amount: '90 ml' },
      { name: '아페롤', ml: 60, amount: '60 ml' },
      { name: '소다수', ml: 50, amount: '50 ml' },
      { name: '오렌지 조각', amount: '1개' },
    ],
    steps: [
      { text: '와인 잔에 얼음을 가득 채운다.', sec: 5 },
      { text: '프로세코, 아페롤, 소다수 순서로 붓는다.', sec: 12 },
      { text: '오렌지 조각을 꽂는다.', sec: 4 },
    ],
    note: '3 · 2 · 1. 순서만 기억하면 된다.',
    rating: 4.1,
    reviews: 189,
  },
  {
    slug: 'espresso-martini',
    ko: '에스프레소 마티니',
    en: 'Espresso Martini',
    era: '1980년대',
    place: '런던',
    photo: `${IMG}n0sx531504372951.jpg`,
    base: '보드카',
    abv: 20,
    ml: 100,
    glass: '쿠프 잔',
    taste: { sweet: 3, sour: 0, bitter: 3, strength: 3, fresh: 1 },
    moods: ['밤', '디저트', '깨어 있는'],
    ingredients: [
      { name: '보드카', ml: 50, amount: '50 ml' },
      { name: '에스프레소', ml: 30, amount: '30 ml' },
      { name: '커피 리큐어', ml: 20, amount: '20 ml' },
    ],
    steps: [
      { text: '갓 내린 에스프레소를 식힌다.', sec: 20 },
      { text: '재료와 얼음을 넣고 세게 흔든다.', sec: 15 },
      { text: '거품이 남도록 걸러 따른다.', sec: 6 },
    ],
    note: '세게 흔들수록 크림 같은 거품이 올라온다.',
    rating: 4.5,
    reviews: 233,
  },
  {
    slug: 'moscow-mule',
    ko: '모스코 뮬',
    en: 'Moscow Mule',
    era: '1940년대',
    place: '로스앤젤레스',
    photo: `${IMG}3pylqc1504370988.jpg`,
    base: '보드카',
    abv: 11,
    ml: 190,
    glass: '구리 머그',
    taste: { sweet: 2, sour: 3, bitter: 0, strength: 2, fresh: 5 },
    moods: ['상쾌한', '가볍게', '생강'],
    ingredients: [
      { name: '진저 비어', ml: 120, amount: '120 ml' },
      { name: '보드카', ml: 50, amount: '50 ml' },
      { name: '라임즙', ml: 20, amount: '20 ml' },
    ],
    steps: [
      { text: '머그에 얼음을 채운다.', sec: 5 },
      { text: '보드카와 라임즙을 붓는다.', sec: 8 },
      { text: '진저 비어로 채우고 한 번 젓는다.', sec: 8 },
    ],
    note: '구리 머그는 손에 닿는 차가움까지 맛의 일부로 만든다.',
    rating: 4.3,
    reviews: 176,
  },
  {
    slug: 'boulevardier',
    ko: '불바디에',
    en: 'Boulevardier',
    era: '1920년대',
    place: '파리',
    photo: `${IMG}km84qi1513705868.jpg`,
    base: '위스키',
    abv: 26,
    ml: 95,
    glass: '쿠프 잔',
    taste: { sweet: 3, sour: 0, bitter: 4, strength: 4, fresh: 0 },
    moods: ['밤', '쌉쌀한', '가을'],
    ingredients: [
      { name: '라이 위스키', ml: 35, amount: '35 ml' },
      { name: '캄파리', ml: 30, amount: '30 ml' },
      { name: '스위트 베르무트', ml: 30, amount: '30 ml' },
      { name: '오렌지 껍질', amount: '1조각' },
    ],
    steps: [
      { text: '믹싱 글라스에 얼음과 재료를 넣는다.', sec: 10 },
      { text: '스무 번 젓는다.', sec: 20 },
      { text: '걸러 따르고 오렌지 향을 뿌린다.', sec: 8 },
    ],
    note: '진 대신 위스키를 쓴 네그로니의 가을 버전.',
    rating: 4.4,
    reviews: 98,
  },
]

export function findCocktail(slug: string | undefined): Cocktail {
  return COCKTAILS.find((c) => c.slug === slug) ?? (COCKTAILS[0] as Cocktail)
}

/** 계량 가능한 재료의 비율 (0~1) — 비율 막대 · 악보 칸에 쓴다 */
export function shares(c: Cocktail): { name: string; share: number }[] {
  const measured = c.ingredients.filter((i) => i.ml !== undefined)
  const total = measured.reduce((sum, i) => sum + (i.ml ?? 0), 0) || 1
  return measured.map((i) => ({ name: i.name, share: (i.ml ?? 0) / total }))
}

export function totalSeconds(c: Cocktail): number {
  return c.steps.reduce((sum, s) => sum + s.sec, 0)
}

export const MOODS = ['식전', '밤', '여름', '가볍게', '쌉쌀한', '새콤한', '클래식', '상쾌한'] as const
export const BASES = ['진', '럼', '테킬라', '위스키', '보드카', '아페롤'] as const

/** 목적격 조사 — 받침이 있으면 '을', 없으면 '를' (맨해튼을 · 네그로니를) */
export function withObject(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0
  return `${word}${hasFinal ? '을' : '를'}`
}
