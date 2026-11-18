/**
 * /dev/style 전용 사진 — TheCocktailDB 공개 이미지. 이름은 같은 DB의 검색 결과와 파일명을 대조했다.
 * 실제 화면은 MSW 목 데이터를 거친다 (AGENTS §2 — /dev/* 예외).
 */
export const PHOTOS = [
  'https://www.thecocktaildb.com/images/media/drink/metwgh1606770327.jpg',
  'https://www.thecocktaildb.com/images/media/drink/5noda61589575158.jpg',
  'https://www.thecocktaildb.com/images/media/drink/qgdu971561574065.jpg',
  'https://www.thecocktaildb.com/images/media/drink/vrwquq1478252802.jpg',
  'https://www.thecocktaildb.com/images/media/drink/upgsue1668419912.jpg',
  'https://www.thecocktaildb.com/images/media/drink/squyyq1439907312.jpg',
] as const

/** 사진과 같은 순서 — 표본에 '칵테일 1' 같은 자리표시 이름을 쓰지 않는다 (사용자 2026-11-18) */
const NAMES = ['모히토', '마가리타', '네그로니', '올드 패션드', '피나 콜라다', '민트 줄렙'] as const

export function photo(index: number): string {
  return PHOTOS[index % PHOTOS.length] ?? PHOTOS[0]
}

export function photoName(index: number): string {
  return NAMES[index % NAMES.length] ?? NAMES[0]
}
