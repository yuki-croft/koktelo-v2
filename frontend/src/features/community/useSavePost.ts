import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api, segment } from '../../shared/api/client'
import { invalidate } from '../../shared/api/queries'
import type { PostDetail, PostInput } from '../../shared/api/types'
import { shrinkPhoto } from '../../shared/image/shrinkPhoto'

/** 사진이 있으면 1MB 이하로 줄여(1-Pager 020 §5) 먼저 올리고 글을 만들거나 고친 뒤 글 화면으로 간다 */
export function useSavePost(original?: PostDetail) {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: async ({ payload, photo }: { payload: PostInput; photo: File | null }) => {
      let imageMediaId = payload.imageMediaId
      if (photo?.size) {
        const upload = new FormData()
        const small = await shrinkPhoto(photo)
        upload.append('image', small, small.name)
        const uploaded = await api.post<{ mediaId: string }>('/uploads', upload)
        imageMediaId = uploaded.mediaId
      }
      const body = { ...payload, imageMediaId }
      return original
        ? api.patch<{ id: string }>(`/posts/${segment(original.id)}`, body)
        : api.post<{ id: string }>('/posts', body)
    },
    onSuccess: async ({ id }) => {
      await invalidate('/posts', '/cocktails', '/me')
      void navigate(`/community/posts/${segment(id)}`, { replace: true })
    },
  })
}
