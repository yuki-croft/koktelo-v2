import { useEffect, useRef, useState, type RefObject } from 'react'
import { useCalm } from '../../site/motion'

/**
 * 스마트 스택 — 세로로 한 장씩 걸리는(scroll-snap) 목록을 실제 겹쳐 쌓인 카드처럼 움직인다.
 * 스크롤 위치에서 장마다 진행값을 계산해 --pn(위로 넘어가는 정도, -1~0)을 준다:
 * 넘어가는 장은 그 자리에 머문 채 작아지고 흐려지며, 다음 장이 그 위로 올라와 덮는다(iOS Smart Stack).
 * 멈추면 그 장을 알려 준다(뒤 사진이 그 잔으로 바뀐다). 동작 줄이기 · lite에서는 겹침 없이 그냥 넘어간다.
 */
export function useStack(listRef: RefObject<HTMLElement | null>, onSettle: (index: number) => void) {
  const calm = useCalm()
  const [index, setIndex] = useState(0)
  const settleRef = useRef(onSettle)
  useEffect(() => {
    settleRef.current = onSettle
  }, [onSettle])

  useEffect(() => {
    const el = listRef.current
    if (!el) return
    let frame = 0
    let timer = 0
    const items = () => [...el.children] as HTMLElement[]
    const update = () => {
      frame = 0
      const h = el.clientHeight || 1
      const pos = el.scrollTop / h
      items().forEach((child, i) => {
        const p = Math.max(-1, Math.min(1, i - pos))
        child.style.setProperty('--pn', calm ? '0' : String(Math.min(0, p)))
      })
      const now = Math.round(pos)
      setIndex(now)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => settleRef.current(Math.round(el.scrollTop / (el.clientHeight || 1))), 160)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      el.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [listRef, calm])

  const go = (i: number) => {
    const el = listRef.current
    if (!el) return
    el.scrollTo({ top: i * el.clientHeight, behavior: calm ? 'auto' : 'smooth' })
  }
  return { index, go }
}
