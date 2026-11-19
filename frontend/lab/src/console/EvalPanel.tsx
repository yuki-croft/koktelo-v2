import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { LabTheme } from '../site/theme'
import { CRITERIA, EMPTY_EVAL, GRADES, STORAGE_KEY, hasContent, parseBook, setGrade, setNote, toMarkdown, type EvalBook } from '../shared/evaluation'

function load(): EvalBook {
  try {
    return parseBook(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return {}
  }
}

function today(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * 평가 — 지금 보는 후보(나란히면 둘)를 D-013 §2 기준으로 표시하고 메모한다.
 * 이 브라우저에만 저장, "토론에 붙일 글로 복사"로 D-013에 사용자 평가로 옮긴다.
 */
export function EvalPanel({ shown, all }: { shown: LabTheme[]; all: readonly LabTheme[] }) {
  const [book, setBook] = useState<EvalBook>(load)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(book))
    } catch {
      // 저장 공간이 막혀 있어도 이 화면 안에서는 계속 쓸 수 있다
    }
  }, [book])

  const markdown = toMarkdown(book, all, today())
  const done = all.filter((t) => {
    const e = book[t.id]
    return e && Object.keys(e.grades).length > 0
  }).length

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="c-eval">
      <p className="c-dim">
        기준은 D-013 §2. 한 번 더 누르면 지워집니다. 이 브라우저에만 저장되고, 결론은 토론 문서에 옮겨야 남습니다.
      </p>
      {shown.map((theme) => {
        const e = book[theme.id] ?? EMPTY_EVAL
        return (
          <section key={theme.id} className="c-eval-card" aria-label={`${theme.name} 평가`}>
            <h3 className="c-eval-name">{theme.name}</h3>
            <ol className="c-eval-list">
              {CRITERIA.map((c) => (
                <li key={c.no} className="c-eval-row">
                  <span className="c-eval-label" title={c.hint}>
                    <span className="c-eval-no">{c.no}</span>
                    {c.label}
                  </span>
                  <span className="c-seg c-seg--small" role="group" aria-label={`${theme.name} · ${c.label}`}>
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={e.grades[c.no] === g}
                        data-grade={g}
                        onClick={() => setBook((b) => setGrade(b, theme.id, c.no, g))}
                      >
                        {g}
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ol>
            <label className="c-eval-note">
              <span className="c-dim">메모 — 무엇이 좋고 무엇이 걸리는지, 살릴 부분</span>
              <textarea
                rows={3}
                value={e.note}
                maxLength={2000}
                onChange={(ev) => {
                  const note = ev.target.value
                  setBook((b) => setNote(b, theme.id, note))
                }}
              />
            </label>
          </section>
        )
      })}
      <div className="c-code">
        <span className="c-dim">
          평가한 후보 {done}/{all.length}
        </span>
        <pre>{markdown}</pre>
        <span className="c-adjust-actions">
          <button type="button" className="c-link" disabled={!all.some((t) => hasContent(book[t.id]))} onClick={copy}>
            {copied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={14} />}
            {copied ? '복사됨' : '토론에 붙일 글로 복사'}
          </button>
          <button
            type="button"
            className="c-link"
            disabled={Object.keys(book).length === 0}
            onClick={() => {
              if (window.confirm('이 브라우저에 저장된 평가 메모를 모두 지울까요? 되돌릴 수 없습니다.')) setBook({})
            }}
          >
            모두 지우기
          </button>
        </span>
      </div>
    </div>
  )
}
