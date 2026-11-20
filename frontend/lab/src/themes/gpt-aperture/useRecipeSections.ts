import { useEffect, useRef, useState } from 'react'
import { sectionAt, scrollTargetFor } from '../../../../src/features/dev/style/scrollSpy'

const LINE = 24

/** 이동과 추적에 같은 기준선을 사용한다(D-009). 본문은 항상 펼쳐져 있다. */
export function useRecipeSections() {
  const [active, setActive] = useState(0)
  const headings = useRef<(HTMLHeadingElement | null)[]>([])
  const destination = useRef<{ index: number; top: number } | null>(null)
  useEffect(() => {
    let frame = 0
    function measure() {
      frame = 0
      const tops = headings.current.map((node) => node?.getBoundingClientRect().top ?? Infinity)
      const chosen = destination.current
      if (
        chosen &&
        Math.abs(window.scrollY - chosen.top) <= 2 &&
        tops[chosen.index]! >= 0 &&
        tops[chosen.index]! < window.innerHeight
      ) {
        setActive(chosen.index)
        return
      }
      destination.current = null
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      setActive(sectionAt(tops, LINE, atEnd))
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])
  function jump(index: number) {
    const node = headings.current[index]
    if (!node) return
    const max = document.documentElement.scrollHeight - window.innerHeight
    const top = scrollTargetFor(node.getBoundingClientRect().top + window.scrollY, LINE, max)
    node.focus({ preventScroll: true })
    // 이동은 즉시 완료하고 렌즈만 뒤따르게 해 중간 섹션을 활성화하는 튐을 피한다.
    window.scrollTo({ top, behavior: 'instant' })
    destination.current = { index, top: window.scrollY }
    setActive(index)
  }
  function registerHeading(index: number, node: HTMLHeadingElement | null) {
    headings.current[index] = node
  }
  return { active, registerHeading, jump }
}
