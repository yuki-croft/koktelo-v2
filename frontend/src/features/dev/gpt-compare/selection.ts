export const CANDIDATES = ['thin-glass', 'soft-frost', 'solid-fluid', 'metal-clear'] as const
export type Candidate = (typeof CANDIDATES)[number]
export interface Selection {
  first: Candidate
  second: Candidate
  compare: boolean
}
const isCandidate = (value: string | null): value is Candidate =>
  CANDIDATES.some((c) => c === value)

export function readSelection(search: string): Selection {
  const params = new URLSearchParams(search)
  const a = params.get('a')
  const b = params.get('b')
  const first = isCandidate(a) ? a : 'thin-glass'
  const second = isCandidate(b) && b !== first ? b : CANDIDATES.find((c) => c !== first)!
  return {
    first,
    second: b === null && first !== 'solid-fluid' ? 'solid-fluid' : second,
    compare: params.get('view') !== 'single',
  }
}

export function chooseCandidate(
  current: Selection,
  side: 'first' | 'second',
  value: Candidate,
): Selection {
  if (side === 'first')
    return {
      ...current,
      first: value,
      second: current.second === value ? current.first : current.second,
    }
  return {
    ...current,
    second: value,
    first: current.first === value ? current.second : current.first,
  }
}

export function selectionSearch(selection: Selection): string {
  return new URLSearchParams({
    a: selection.first,
    b: selection.second,
    view: selection.compare ? 'compare' : 'single',
  }).toString()
}
