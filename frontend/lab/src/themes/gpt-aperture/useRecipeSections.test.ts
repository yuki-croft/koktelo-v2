import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRecipeSections } from './useRecipeSections'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function recipe() {
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('scrollY', 0)
  vi.stubGlobal('innerHeight', 1000)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback)
    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(1400)
  vi.spyOn(window, 'scrollTo').mockImplementation((options?: ScrollToOptions | number) => {
    if (typeof options === 'object') window.scrollY = options.top ?? 0
  })
  const hook = renderHook(() => useRecipeSections())
  const headings = [100, 650, 1200].map((top, index) => {
    const heading = document.createElement('h2')
    heading.tabIndex = -1
    document.body.append(heading)
    vi.spyOn(heading, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, top - window.scrollY, 500, 30),
    )
    hook.result.current.registerHeading(index, heading)
    return heading
  })
  function flush() {
    act(() => {
      for (const callback of frames.splice(0)) callback(0)
    })
  }
  function scroll(top: number) {
    window.scrollY = top
    window.dispatchEvent(new Event('scroll'))
    flush()
  }
  flush()
  return { ...hook, headings, flush, scroll }
}

describe('연속 레시피 목차', () => {
  it('짧은 문서 끝에 도착해도 선택한 제조법을 맛으로 바꾸지 않고 제목에 초점을 준다', () => {
    const view = recipe()
    act(() => view.result.current.jump(1))
    view.scroll(400)
    expect(window.scrollY).toBe(400)
    expect(document.activeElement).toBe(view.headings[1])
    expect(view.result.current.active).toBe(1)
  })

  it('목차 이동 뒤 직접 스크롤하면 위치 추적을 다시 시작하고 끝에서는 맛을 표시한다', () => {
    const view = recipe()
    act(() => view.result.current.jump(1))
    view.scroll(350)
    expect(view.result.current.active).toBe(0)
    view.scroll(400)
    expect(view.result.current.active).toBe(2)
  })
})
