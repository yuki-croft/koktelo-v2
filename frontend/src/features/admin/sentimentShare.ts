/** 여론 통계의 분위기 비율(1-Pager 023). DOM 없이 계산만 한다(node --test로 검사). */

export type Counts = { positive: number; neutral: number; negative: number }
export type Share = { positive: number; neutral: number; negative: number; rated: number }

/** 각 분위기의 백분율(정수, 합 100). 매긴 글이 없으면 모두 0. 반올림 오차는 가장 큰 쪽에 몰아 합을 맞춘다. */
export function sentimentShare(counts: Counts): Share {
  const rated = counts.positive + counts.neutral + counts.negative
  if (rated === 0) return { positive: 0, neutral: 0, negative: 0, rated: 0 }
  const raw = {
    positive: Math.round((counts.positive / rated) * 100),
    neutral: Math.round((counts.neutral / rated) * 100),
    negative: Math.round((counts.negative / rated) * 100),
  }
  const largest = (Object.keys(raw) as (keyof Counts)[]).reduce((a, b) => (counts[b] > counts[a] ? b : a))
  raw[largest] += 100 - (raw.positive + raw.neutral + raw.negative)
  return { ...raw, rated }
}

export const sentimentLabel = { positive: '긍정', neutral: '중립', negative: '부정' } as const
