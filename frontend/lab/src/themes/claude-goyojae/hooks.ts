import { useEffect, useRef, useState, type RefObject } from 'react'

/** 처음 화면에 들어왔는가 — 한 번 보이면 그대로(다시 숨기지 않는다). 사진이 천천히 드러나는 데 쓴다 */
export function useSeen<E extends HTMLElement>(threshold = 0.2): [RefObject<E | null>, boolean] {
  const ref = useRef<E | null>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen]
}

/**
 * 목록 중 화면 가운데 띠에 들어온 항목 — 상세의 "만드는 법"은 읽는 단계에만 먹이 스민다.
 * 화면 높이의 가운데 30% 띠를 기준으로 가장 최근에 들어온 항목을 고른다.
 */
export function useReading(listRef: RefObject<HTMLElement | null>): number {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const items = [...list.children] as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setIndex(items.indexOf(e.target as HTMLElement))
        }
      },
      { rootMargin: '-35% 0px -35% 0px' },
    )
    items.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [listRef])
  return index
}
