import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api, withParams } from '../../shared/api/client'
import { invalidate, useResource } from '../../shared/api/queries'
import type { Comment, Page } from '../../shared/api/types'
import { dateText, numberText } from '../../shared/text'
import { AsyncData, FormError, Paging, State } from '../../shared/ui'

/** 게시글 댓글 목록과 작성 폼 (Post.tsx에서 분리) */
export function Comments({
  apiPath,
  canWrite,
  returnTo,
}: {
  apiPath: string
  canWrite: boolean
  returnTo: string
}) {
  const [page, setPage] = useState(0)
  const [body, setBody] = useState('')
  const path = `${apiPath}/comments`
  const result = useResource<Page<Comment>>(withParams(path, { page, size: 20 }))
  const mutation = useMutation({
    mutationFn: (text: string) => api.post(path, { body: text }),
    onSuccess: () => {
      setBody('')
      setPage(0)
      return invalidate('/posts')
    },
  })

  return (
    <section className="thread-panel">
      <h2>댓글{result.data ? ` ${numberText(result.data.totalElements)}` : ''}</h2>
      <AsyncData result={result} label="댓글을">
        {(data) =>
          data.items.length ? (
            <>
              <ul className="thread-list">
                {data.items.map((comment) => (
                  <li key={comment.id}>
                    <strong>{comment.author.nickname}</strong>
                    <time dateTime={comment.createdAt}>{dateText(comment.createdAt)}</time>
                    <p className="formatted-text">{comment.body}</p>
                  </li>
                ))}
              </ul>
              <Paging page={data} onPage={setPage} />
            </>
          ) : (
            <State title="아직 댓글이 없어요" />
          )
        }
      </AsyncData>
      {canWrite ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (body.trim()) mutation.mutate(body.trim())
          }}
          className="inline-form"
        >
          <label className="field">
            댓글 쓰기
            <textarea
              rows={3}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={1000}
              required
            />
          </label>
          <button
            type="submit"
            className="button button-solid"
            disabled={mutation.isPending || !body.trim()}
          >
            댓글 등록
          </button>
          <FormError error={mutation.error} />
        </form>
      ) : (
        <Link className="button button-glass" to={withParams('/login', { returnTo })}>
          로그인하고 댓글 쓰기
        </Link>
      )}
    </section>
  )
}
