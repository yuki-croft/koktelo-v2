import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

function isIngredientPath(pathname: string) {
  return pathname === '/ingredients' || pathname.startsWith('/ingredients/')
}

export function ScrollPosition() {
  const { key, pathname, hash } = useLocation()
  const navigation = useNavigationType()
  const positions = useRef(new Map<string, number>())
  const previousPath = useRef(pathname)

  useLayoutEffect(() => {
    const previous = history.scrollRestoration
    history.scrollRestoration = 'manual'
    return () => {
      history.scrollRestoration = previous
    }
  }, [])

  useLayoutEffect(() => {
    const saved = positions.current
    const inPlace =
      previousPath.current === pathname ||
      (isIngredientPath(previousPath.current) && isIngredientPath(pathname))
    previousPath.current = pathname

    let pending: ResizeObserver | undefined
    let timeout: number | undefined
    let target: number | undefined
    if (!hash) {
      if (navigation === 'POP') target = saved.get(key) ?? (inPlace ? window.scrollY : 0)
      else if (!inPlace) target = 0
    }

    function remember() {
      if (pending) return
      saved.set(key, window.scrollY)
      if (saved.size > 100) {
        const oldest = saved.keys().next().value
        if (oldest !== undefined) saved.delete(oldest)
      }
    }

    function stopWaiting() {
      pending?.disconnect()
      pending = undefined
      window.clearTimeout(timeout)
      window.removeEventListener('wheel', cancel)
      window.removeEventListener('touchstart', cancel)
      window.removeEventListener('keydown', cancel)
    }

    function cancel() {
      stopWaiting()
      remember()
    }

    function restore(top: number) {
      stopWaiting()
      if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: 'auto' })
      remember()
    }

    if (
      target !== undefined &&
      target > document.documentElement.scrollHeight - window.innerHeight
    ) {
      const scrollTop = target
      pending = new ResizeObserver(() => {
        if (scrollTop <= document.documentElement.scrollHeight - window.innerHeight)
          restore(scrollTop)
      })
      pending.observe(document.body)
      timeout = window.setTimeout(cancel, 1400)
      window.addEventListener('wheel', cancel, { passive: true })
      window.addEventListener('touchstart', cancel, { passive: true })
      window.addEventListener('keydown', cancel)
    } else if (target !== undefined) restore(target)
    else remember()

    window.addEventListener('scroll', remember, { passive: true })
    return () => {
      stopWaiting()
      window.removeEventListener('scroll', remember)
    }
  }, [key, pathname, navigation, hash])

  return null
}
