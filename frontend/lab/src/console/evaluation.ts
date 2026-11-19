/**
 * 사용자 평가 메모 — 후보를 보면서 D-013 §2 기준별로 표시하고, 토론 문서에 붙일 글로 복사한다.
 * 이 브라우저(localStorage)에만 저장된다. 결정이 아니라 토론의 근거1(사용자 판정) 자료.
 */
export const CRITERIA = [
  { no: 1, label: '현대미술 같은가', hint: '미술관 흉내가 아니라 보는 방식 자체가 달라지는가' },
  { no: 2, label: '도전적인가', hint: '다른 앱에 그대로 옮겨 붙일 수 없는가' },
  { no: 3, label: '콘텐츠가 주인공인가', hint: '효과가 사진 · 이름보다 크게 말하지 않는가, AI티가 없는가' },
  { no: 4, label: '쓸 수 있는가', hint: '무엇을 누를지 바로 아는가, 작은 화면 · 젖은 손에서도' },
  { no: 5, label: '글래스가 제 역할인가', hint: '넣은 곳은 유리여야 할 이유가, 뺀 곳은 빼는 편이 나은가' },
  { no: 6, label: '9개 화면 일관성', hint: '홈만 좋고 목록 · 글쓰기 · 로그인에서 무너지지 않는가' },
  { no: 7, label: '길 찾기', hint: '지금 어디인지, 다른 화면으로 어떻게 가는지 아는가' },
  { no: 8, label: '반복 사용', hint: '열 번째 방문에도 피곤하지 않은가' },
  { no: 9, label: '확장성', hint: '검색 · 필터 · 댓글 · 관리자 기능을 넣어도 버티는가' },
] as const

export const GRADES = ['좋음', '보통', '약함'] as const
export type Grade = (typeof GRADES)[number]

export interface Evaluation {
  grades: Partial<Record<number, Grade>>
  note: string
}

/** 후보 id → 평가 */
export type EvalBook = Record<string, Evaluation>

export const EMPTY_EVAL: Evaluation = { grades: {}, note: '' }
export const STORAGE_KEY = 'koktelo-lab-eval-v1'

function isGrade(value: unknown): value is Grade {
  return typeof value === 'string' && (GRADES as readonly string[]).includes(value)
}

/** 저장된 글을 믿지 않고 모양을 확인하며 읽는다 (깨졌으면 빈 평가) */
export function parseBook(raw: string | null): EvalBook {
  if (!raw) return {}
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return {}
  }
  if (typeof data !== 'object' || data === null) return {}
  const book: EvalBook = {}
  for (const [id, value] of Object.entries(data as Record<string, unknown>)) {
    if (typeof value !== 'object' || value === null) continue
    const v = value as { grades?: unknown; note?: unknown }
    const grades: Partial<Record<number, Grade>> = {}
    if (typeof v.grades === 'object' && v.grades !== null) {
      for (const [no, grade] of Object.entries(v.grades as Record<string, unknown>)) {
        const n = Number(no)
        if (CRITERIA.some((c) => c.no === n) && isGrade(grade)) grades[n] = grade
      }
    }
    book[id] = { grades, note: typeof v.note === 'string' ? v.note.slice(0, 2000) : '' }
  }
  return book
}

export function hasContent(e: Evaluation | undefined): boolean {
  return !!e && (Object.keys(e.grades).length > 0 || e.note.trim() !== '')
}

/** 같은 등급을 다시 누르면 지운다 */
export function setGrade(book: EvalBook, id: string, no: number, grade: Grade): EvalBook {
  const prev = book[id] ?? EMPTY_EVAL
  const grades = { ...prev.grades }
  if (grades[no] === grade) delete grades[no]
  else grades[no] = grade
  return { ...book, [id]: { ...prev, grades } }
}

export function setNote(book: EvalBook, id: string, note: string): EvalBook {
  const prev = book[id] ?? EMPTY_EVAL
  return { ...book, [id]: { ...prev, note } }
}

/** 표 칸 안에서 줄바꿈 · 세로선이 표를 깨지 않게 */
function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' / ').trim()
}

/** 토론 문서(D-013 등)에 그대로 붙일 마크다운 — 평가한 후보만 */
export function toMarkdown(book: EvalBook, themes: readonly { id: string; name: string }[], when: string): string {
  const rows = themes.filter((t) => hasContent(book[t.id]))
  if (rows.length === 0) return '<!-- 아직 평가한 후보가 없습니다 -->'
  const head = ['후보', ...CRITERIA.map((c) => `${c.no} ${c.label}`), '메모']
  const lines = [
    `#### 사용자 평가 · ${when} (비교 사이트 평가 메모)`,
    '',
    `| ${head.join(' | ')} |`,
    `|${head.map(() => '---').join('|')}|`,
  ]
  for (const t of rows) {
    const e = book[t.id] ?? EMPTY_EVAL
    const grades = CRITERIA.map((c) => e.grades[c.no] ?? '·')
    lines.push(`| ${cell(t.name)} (\`${t.id}\`) | ${grades.join(' | ')} | ${cell(e.note) || '·'} |`)
  }
  return lines.join('\n')
}
