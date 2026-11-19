import { describe, expect, it } from 'vitest'
import { cycle, isLabMessage, normalizePath, NO_TWEAKS, readState, readTweaks, siteUrl, tweakCss, writeTweaks } from './protocol'

const IDS = ['base', 'claude-gallery', 'claude-score'] as const

describe('비교 사이트 상태', () => {
  it('쿼리에서 후보 · 테마 · 품질을 읽고, 모르는 값은 기본값으로 돌린다', () => {
    expect(readState('?theme=claude-score&scheme=dark&q=lite', IDS)).toEqual({
      theme: 'claude-score',
      scheme: 'dark',
      quality: 'lite',
    })
    expect(readState('?theme=nope&scheme=blue&q=ultra', IDS)).toEqual({
      theme: 'base',
      scheme: 'light',
      quality: 'liquid',
    })
  })

  it('콘솔의 두 번째 칸은 다른 키에서 후보를 읽는다', () => {
    expect(readState('?t=base&t2=claude-gallery', IDS, { theme: 't2' }).theme).toBe('claude-gallery')
  })

  it('사이트 주소는 상태를 쿼리에, 경로를 해시에 담는다', () => {
    const url = siteUrl({ theme: 'base', scheme: 'dark', quality: 'standard' }, 'a', '/cocktails/negroni')
    expect(url).toBe('index.html?theme=base&scheme=dark&q=standard&frame=a#/cocktails/negroni')
  })

  it('경로가 비었거나 슬래시로 시작하지 않으면 홈', () => {
    expect(normalizePath(undefined)).toBe('/')
    expect(normalizePath('javascript:alert(1)')).toBe('/')
    expect(normalizePath('/me')).toBe('/me')
  })

  it('후보 순환은 양 끝에서 돈다', () => {
    expect(cycle(IDS, 'claude-score', 1)).toBe('base')
    expect(cycle(IDS, 'base', -1)).toBe('claude-score')
  })

  it('모르는 메시지는 거른다', () => {
    expect(isLabMessage({ type: 'lab:route', frame: 'a', path: '/' })).toBe(true)
    expect(isLabMessage({ type: 'other' })).toBe(false)
    expect(isLabMessage('lab:state')).toBe(false)
  })

  it('디자인 조정: 바꾼 값만 후보 CSS 조각이 되고, 주소로 오가며 범위를 벗어나면 잘린다', () => {
    expect(tweakCss('gpt-x', NO_TWEAKS)).toContain('바꾼 값이 없습니다')
    expect(tweakCss('gpt-x', { ...NO_TWEAKS, radius: 0, ratio: '1 / 1' })).toBe(
      [":root[data-lab-theme='gpt-x'] {", '  --k-radius-photo: 0px;', '  --k-photo-ratio: 1 / 1;', '}'].join('\n'),
    )
    const q = new URLSearchParams()
    writeTweaks(q, { radius: 12, gap: 64, max: null, ratio: '3 / 4' })
    expect(readTweaks(`?${q.toString()}`)).toEqual({ radius: 12, gap: 64, max: null, ratio: '3 / 4' })
    expect(readTweaks('?tr=999&tg=abc&tp=9%20%2F%201')).toEqual({ radius: 40, gap: null, max: null, ratio: null })
  })
})
