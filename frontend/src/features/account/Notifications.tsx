import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api, segment, withParams } from '../../shared/api/client'
import { invalidate, useResource } from '../../shared/api/queries'
import type { Notification, Page } from '../../shared/api/types'
import { internalPath, useListLocation } from '../../shared/location'
import { dateText } from '../../shared/text'
import { AsyncData, FormError, PageHeading, Paging, State } from '../../shared/ui'

/** 알림 목록: 누르면 읽음 처리 후 대상 화면으로 간다 */

export function Notifications() {
  const { page, setPage } = useListLocation()
  const result = useResource<Page<Notification>>(withParams('/me/notifications', { page, size: 16 }))
  const navigate = useNavigate()
  const read = useMutation({
    mutationFn: (id: string) => api.put(`/me/notifications/${segment(id)}/read`),
    onSuccess: () => invalidate('/me/notifications'),
  })

  function open(note: Notification) {
    const go = () => {
      if (note.targetPath) void navigate(internalPath(note.targetPath))
    }
    if (!note.read) read.mutate(note.id, { onSuccess: go })
    else go()
  }

  return (
    <div className="narrow-page">
      <PageHeading title="알림" />
      <AsyncData result={result} label="알림을">
        {(data) => (
          <>
            {data.items.length ? (
              <ul className="record-list notification-list">
                {data.items.map((note) => (
                  <li key={note.id}>
                    <button
                      type="button"
                      className="record-button"
                      data-unread={!note.read || undefined}
                      disabled={read.isPending}
                      onClick={() => open(note)}
                    >
                      <strong>{note.title}</strong>
                      <small>{note.description}</small>
                      <time dateTime={note.createdAt}>{dateText(note.createdAt)}</time>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <State title="아직 받은 알림이 없어요" />
            )}
            <Paging page={data} onPage={setPage} />
          </>
        )}
      </AsyncData>
      <FormError error={read.error} />
    </div>
  )
}
