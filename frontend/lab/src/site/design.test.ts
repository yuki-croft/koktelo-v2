import { describe, expect, it } from 'vitest'
import { designSearch, loadDesign } from './design'

const IDS = ['base', 'claude-gallery', 'claude-score'] as const
const saved = JSON.stringify({ theme: 'claude-gallery', scheme: 'dark', quality: 'lite', tweaks: { radius: 99 } })

describe('사이트 디자인 상태', () => {
  it('저장값으로 열리고, 주소에 있는 것만 주소가 이긴다', () => {
    expect(loadDesign('', IDS, saved)).toEqual({
      theme: 'claude-gallery',
      scheme: 'dark',
      quality: 'lite',
      tweaks: { radius: 40, gap: null, max: null, ratio: null },
      layout: {},
    })
    const s = loadDesign('?theme=claude-score', IDS, saved)
    expect(s.theme).toBe('claude-score')
    expect(s.scheme).toBe('dark')
  })

  it('저장값이 깨졌거나 모르는 후보면 기본값', () => {
    expect(loadDesign('', IDS, '{oops').theme).toBe('base')
    expect(loadDesign('', IDS, JSON.stringify({ theme: 'gone', scheme: 'blue' }))).toMatchObject({ theme: 'base', scheme: 'light' })
    expect(loadDesign('?theme=gone', IDS, saved).theme).toBe('claude-gallery')
  })

  it('공유 링크 쿼리는 다시 읽으면 같은 상태', () => {
    const state = loadDesign('', IDS, saved)
    expect(loadDesign(designSearch(state), IDS, null)).toEqual(state)
  })
})
