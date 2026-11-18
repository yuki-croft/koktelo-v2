/**
 * 섹션 이동(고정 탭 · D-009 제안)의 현재 섹션 판정 — 탭 이동과 스크롤 추적이 **같은 기준선**을 쓴다.
 *   기준선(line): 스크롤 영역 위에서부터 고정 캡슐 아래 + 여백까지의 거리. 탭을 누르면 그 섹션 제목을 이 선에 맞춰 이동한다.
 *   제목 윗변이 기준선(허용 오차 포함)에 닿았거나 지난 마지막 섹션이 현재 섹션이다.
 *   스크롤 끝에 닿으면 마지막 섹션 — 짧은 마지막 섹션은 기준선까지 올라오지 못한다.
 * GPT D-009 M-2 P1: 이동은 `캡슐 높이 + 20`, 추적은 `캡슐 아래 + 8`로 기준이 달라 리뷰 도착 뒤 '맛'이 선택됐다.
 */
export const SCROLL_SPY_TOLERANCE = 2

export function sectionAt(headingTops: readonly number[], line: number, atEnd: boolean): number {
  if (headingTops.length === 0) return 0
  if (atEnd) return headingTops.length - 1
  let index = 0
  headingTops.forEach((top, i) => {
    if (top <= line + SCROLL_SPY_TOLERANCE) index = i
  })
  return index
}

/** 제목을 기준선에 맞추는 스크롤 위치 (스크롤 범위 안으로 자른다) */
export function scrollTargetFor(headingOffset: number, line: number, maxScroll: number): number {
  return Math.min(Math.max(headingOffset - line, 0), Math.max(maxScroll, 0))
}
