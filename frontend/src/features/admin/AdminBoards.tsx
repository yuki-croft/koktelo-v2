import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, segment } from '../../shared/api/client'
import { invalidate, useResource } from '../../shared/api/queries'
import type { BoardKind, ManagedBoard } from '../../shared/api/types'
import { AsyncData, FormError, State } from '../../shared/ui'

const kindLabel: Record<BoardKind, string> = { recipe: '레시피', general: '일반 글' }
const kindHint: Record<BoardKind, string> = {
  recipe: '재료 · 분량 · 조주법을 받고 도감에 등록할 수 있어요.',
  general: '제목 · 본문 · 사진만 받아요.',
}
const KEY_PATTERN = '[a-z][a-z0-9\\-]{1,19}'

/** 관리자 › 커뮤니티 › 게시판: 기존 게시판 설정 + 새 게시판 추가 (1-Pager 017) */
export function ManagedBoards() {
  const result = useResource<ManagedBoard[]>('/admin/boards')
  return (
    <div className="ops-area">
      <NewBoardForm />
      <AsyncData result={result} label="게시판을">
        {(data) =>
          data.length ? (
            data.map((board) => <BoardForm key={board.key} board={board} />)
          ) : (
            <State title="아직 게시판이 없어요" />
          )
        }
      </AsyncData>
    </div>
  )
}

type NewBoard = { key: string; kind: BoardKind; name: string; description: string }

function NewBoardForm() {
  const [kind, setKind] = useState<BoardKind>('general')
  const mutation = useMutation({
    mutationFn: (input: NewBoard) => api.post<ManagedBoard>('/admin/boards', input),
    onSuccess: () => invalidate('/admin/boards', '/boards'),
  })
  return (
    <form
      className="paper-form"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        mutation.mutate(
          {
            key: String(data.get('key')).trim(),
            kind,
            name: String(data.get('name')).trim(),
            description: String(data.get('description')).trim(),
          },
          { onSuccess: () => form.reset() },
        )
      }}
    >
      <h2>새 게시판 추가</h2>
      <p className="muted">새 게시판은 목록 맨 아래에 공개 상태로 추가돼요. 주소 키와 종류는 나중에 바꿀 수 없어요.</p>
      <NewBoardFields />
      <KindChoice value={kind} onChange={setKind} />
      <FormError error={mutation.error} />
      {mutation.isSuccess && (
        <p role="status" className="form-success">
          ‘{mutation.data.name}’ 게시판을 추가했어요.
        </p>
      )}
      <button type="submit" className="button button-solid" disabled={mutation.isPending}>
        게시판 추가
      </button>
    </form>
  )
}

function NewBoardFields() {
  return (
    <>
        <div className="form-columns">
          <label className="field">
            게시판 이름
            <input name="name" required maxLength={40} placeholder="예: 자유" />
          </label>
          <label className="field">
            주소 키 <small>영문 소문자 · 숫자 · 하이픈, 2~20자</small>
            <input
              name="key"
              required
              pattern={KEY_PATTERN}
              maxLength={20}
              placeholder="예: free"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
        </div>
        <label className="field">
          설명 <small>선택</small>
          <input name="description" maxLength={160} placeholder="게시판 맨 위에 보이는 한 줄 소개" />
        </label>
    </>
  )
}

function KindChoice({ value, onChange }: { value: BoardKind; onChange: (next: BoardKind) => void }) {
  return (
    <fieldset className="check-group">
      <legend>게시판 종류</legend>
      {(Object.keys(kindLabel) as BoardKind[]).map((kind) => (
        <label className="check-field" key={kind}>
          <input
            type="radio"
            name="kind"
            value={kind}
            checked={value === kind}
            onChange={() => onChange(kind)}
          />
          {kindLabel[kind]}
          <small>{kindHint[kind]}</small>
        </label>
      ))}
    </fieldset>
  )
}

function BoardForm({ board }: { board: ManagedBoard }) {
  const mutation = useMutation({
    mutationFn: (input: Pick<ManagedBoard, 'name' | 'description' | 'enabled'>) =>
      api.patch(`/admin/boards/${segment(board.key)}`, input),
    onSuccess: () => invalidate('/admin/boards', '/boards', '/posts'),
  })
  return (
    <form
      className="paper-form"
      onSubmit={(event) => {
        event.preventDefault()
        const input = new FormData(event.currentTarget)
        const name = String(input.get('name')).trim()
        if (name)
          mutation.mutate({
            name,
            description: String(input.get('description')).trim(),
            enabled: input.has('enabled'),
          })
      }}
    >
      <h2>{board.name}</h2>
      <p className="muted">
        주소 키 {board.key} · {kindLabel[board.kind]}
      </p>
      <label className="field">
        게시판 이름
        <input name="name" required defaultValue={board.name} maxLength={40} />
      </label>
      <label className="field">
        설명
        <input name="description" defaultValue={board.description} maxLength={160} />
      </label>
      <label className="check-field">
        <input type="checkbox" name="enabled" defaultChecked={board.enabled} /> 게시판 공개
      </label>
      <FormError error={mutation.error} />
      {mutation.isSuccess && (
        <p role="status" className="form-success">
          게시판 설정을 저장했어요.
        </p>
      )}
      <button type="submit" className="button button-solid" disabled={mutation.isPending}>
        저장
      </button>
    </form>
  )
}
