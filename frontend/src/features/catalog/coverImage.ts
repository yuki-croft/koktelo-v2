/** 도감 왼쪽 큰 사진 고르기: 커서를 올린 레시피 사진 → 목록에서 첫 사진 → 기본 표지. */

type Item = { slug: string; imageUrl: string | null }

export function coverImage(items: Item[], previewSlug: string | null, fallback: string): string {
  const chosen = items.find((item) => item.slug === previewSlug)?.imageUrl
  return chosen ?? items.find((item) => item.imageUrl)?.imageUrl ?? fallback
}
