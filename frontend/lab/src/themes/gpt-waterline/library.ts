import { createContext, useContext } from 'react'
export const Library = createContext<{ saved: string[]; toggle: (slug: string) => void } | null>(
  null,
)
export function useLibrary() {
  const library = useContext(Library)
  if (!library) throw new Error('수면 셸 안에서 사용하세요.')
  return library
}
