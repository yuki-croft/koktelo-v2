/**
 * /dev/style 전용 사진 — TheCocktailDB 공개 이미지.
 * 실제 화면은 MSW 목 데이터를 거친다 (AGENTS §2 — /dev/* 예외).
 */
export const PHOTOS = [
  'https://www.thecocktaildb.com/images/media/drink/metwgh1606770327.jpg',
  'https://www.thecocktaildb.com/images/media/drink/5noda61589575158.jpg',
  'https://www.thecocktaildb.com/images/media/drink/qgdu971561574065.jpg',
  'https://www.thecocktaildb.com/images/media/drink/vrwquq1478252802.jpg',
  'https://www.thecocktaildb.com/images/media/drink/upgsue1668419912.jpg',
  'https://www.thecocktaildb.com/images/media/drink/xxyywq1454511117.jpg',
] as const

export function photo(index: number): string {
  return PHOTOS[index % PHOTOS.length] ?? PHOTOS[0]
}
