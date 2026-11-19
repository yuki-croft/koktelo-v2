import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useCalm } from '../../site/motion'

/**
 * 스크롤 시차 — 콜라주의 사진마다 깊이(data-depth)가 달라 스크롤하면 서로 다른 속도로 지나간다.
 * 겹친 종이를 넘기는 느낌. 동작 줄이기 · lite에서는 멈춘다(모두 제자리).
 */
export function useParallax(ref: RefObject<HTMLElement | null>) {
  const calm = useCalm()
  useEffect(() => {
    const el = ref.current
    if (!el || calm) {
      el?.style.removeProperty('--sy')
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      // 화면 가운데를 지날 때 0 — 위로 지나가면 음수, 아래에 있으면 양수
      const center = r.top + r.height / 2 - window.innerHeight / 2
      el.style.setProperty('--sy', `${Math.round(-center)}px`)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ref, calm])
}

/**
 * 따라다니는 화살표 — 목록 안에서 "지금 할 것"을 가리키는 펜 화살표가 항목 사이를 옮겨 간다.
 * 항목 위치를 실제로 재서(offsetTop) 옮기므로 줄 높이가 달라도 정확히 그 줄을 가리킨다.
 */
export function usePointerTo(listRef: RefObject<HTMLElement | null>, index: number): { top: number; visible: boolean } {
  const [pos, setPos] = useState({ top: 0, visible: false })
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const measure = () => {
      const item = list.children[index] as HTMLElement | undefined
      setPos(item ? { top: item.offsetTop + item.offsetHeight / 2, visible: true } : { top: 0, visible: false })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(list)
    return () => ro.disconnect()
  }, [listRef, index])
  return pos
}

/** 처음 화면에 들어왔을 때 한 번 그리기 시작 — data-inked로 CSS가 선을 긋는다 */
export function useInked<E extends HTMLElement>(): [RefObject<E | null>, boolean] {
  const ref = useRef<E | null>(null)
  const [inked, setInked] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || inked) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInked(true)
          io.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [inked])
  return [ref, inked]
}
